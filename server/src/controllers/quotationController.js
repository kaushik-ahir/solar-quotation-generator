import Quotation from '../models/Quotation.js';
import QuotationRevision from '../models/QuotationRevision.js';
import AppError from '../utils/AppError.js';
import { getOrCreateSettings } from './settingsController.js';
import { calculateQuotation } from '../services/calculationService.js';
import { generateNextQuotationNumber } from '../services/numberingService.js';
import { generateQuotationPdfBuffer } from '../services/pdfService.js';
import {
  isCloudinaryConfigured,
  uploadPdfToCloudinary,
} from '../services/cloudinaryService.js';

function computeValidUntil(quotationDate, validityDays) {
  const base = quotationDate ? new Date(quotationDate) : new Date();
  const validUntil = new Date(base);
  validUntil.setDate(validUntil.getDate() + Number(validityDays || 15));
  return validUntil;
}

function buildCompanySnapshot(settings, override = {}) {
  return {
    companyName: override.companyName || settings.companyName,
    companyLogoUrl:
      override.companyLogoUrl !== undefined ? override.companyLogoUrl : settings.companyLogoUrl,
    address: override.address !== undefined ? override.address : settings.address,
    contactNumber:
      override.contactNumber !== undefined ? override.contactNumber : settings.contactNumber,
    email: override.email !== undefined ? override.email : settings.email,
    gstin: override.gstin !== undefined ? override.gstin : settings.gstin,
    bankName: override.bankName !== undefined ? override.bankName : settings.bankName,
    accountHolderName:
      override.accountHolderName !== undefined
        ? override.accountHolderName
        : settings.accountHolderName,
    accountNumber:
      override.accountNumber !== undefined ? override.accountNumber : settings.accountNumber,
    ifscCode: override.ifscCode !== undefined ? override.ifscCode : settings.ifscCode,
    branch: override.branch !== undefined ? override.branch : settings.branch,
    authorizedSignatureUrl:
      override.authorizedSignatureUrl !== undefined
        ? override.authorizedSignatureUrl
        : settings.authorizedSignatureUrl,
    authorizedSignatoryName:
      override.authorizedSignatoryName !== undefined
        ? override.authorizedSignatoryName
        : settings.authorizedSignatoryName,
    pdfHeaderAppearance:
      override.pdfHeaderAppearance || settings.pdfHeaderAppearance || 'standard',
    showLogo: override.showLogo !== undefined ? override.showLogo : settings.showLogo,
    showBankDetails:
      override.showBankDetails !== undefined ? override.showBankDetails : settings.showBankDetails,
    showSignature:
      override.showSignature !== undefined ? override.showSignature : settings.showSignature,
  };
}

function buildOwnershipFilter(user) {
  if (user?.role === 'admin') return {};
  return { createdBy: user?._id };
}

function assertQuotationAccess(quotation, user) {
  if (user?.role === 'admin') return;
  if (!quotation.createdBy || quotation.createdBy.toString() !== user?._id?.toString()) {
    throw new AppError('You do not have permission to access this quotation.', 403);
  }
}

export async function getDashboardStats(req, res, next) {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    const ownerFilter = buildOwnershipFilter(req.user);

    const [total, drafts, finalized, thisMonth, recentQuotations] = await Promise.all([
      Quotation.countDocuments(ownerFilter),
      Quotation.countDocuments({ ...ownerFilter, status: 'draft' }),
      Quotation.countDocuments({ ...ownerFilter, status: 'finalized' }),
      Quotation.countDocuments({ ...ownerFilter, createdAt: { $gte: startOfMonth } }),
      Quotation.find(ownerFilter)
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('createdBy', 'name email')
        .select(
          'quotationNumber customer.name customer.mobile systemConfig.calculatedCapacityKwp pricingMethod totals.totalQuotationAmount totals.customerPayableAmount status revisionNumber quotationDate createdAt createdBy'
        ),
    ]);

    res.json({
      success: true,
      data: {
        total,
        drafts,
        finalized,
        thisMonth,
        recentQuotations,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listQuotations(req, res, next) {
  try {
    const {
      search = '',
      status = 'all',
      pricingMethod = 'all',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20,
    } = req.query;

    const filter = { ...buildOwnershipFilter(req.user) };
    if (status === 'draft' || status === 'finalized') {
      filter.status = status;
    }
    if (pricingMethod === 'package' || pricingMethod === 'itemwise') {
      filter.pricingMethod = pricingMethod;
    }
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { quotationNumber: regex },
        { 'customer.name': regex },
        { 'customer.mobile': regex },
      ];
    }

    const allowedSort = {
      createdAt: 'createdAt',
      quotationDate: 'quotationDate',
      totalAmount: 'totals.totalQuotationAmount',
      quotationNumber: 'quotationNumber',
    };
    const sortField = allowedSort[sortBy] || 'createdAt';
    const sortDir = sortOrder === 'asc' ? 1 : -1;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [items, totalCount] = await Promise.all([
      Quotation.find(filter)
        .populate('createdBy', 'name email')
        .sort({ [sortField]: sortDir })
        .skip(skip)
        .limit(limitNum),
      Quotation.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items,
        pagination: {
          page: pageNum,
          limit: limitNum,
          totalCount,
          totalPages: Math.ceil(totalCount / limitNum) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getQuotationById(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id).populate('createdBy', 'name email');
    if (!quotation) {
      throw new AppError('Quotation not found.', 404);
    }
    assertQuotationAccess(quotation, req.user);
    res.json({ success: true, data: quotation });
  } catch (err) {
    next(err);
  }
}

export function calculateQuotationPreview(req, res, next) {
  try {
    const calculated = calculateQuotation(req.body);
    res.json({ success: true, data: calculated });
  } catch (err) {
    next(err);
  }
}

export async function createQuotation(req, res, next) {
  try {
    const settings = await getOrCreateSettings();
    const quotationDate = req.body.quotationDate ? new Date(req.body.quotationDate) : new Date();
    const validityDays = req.body.validityDays || settings.defaultValidityDays || 15;
    const validUntilDate = computeValidUntil(quotationDate, validityDays);

    const quotationNumber = await generateNextQuotationNumber({
      prefix: settings.quotationPrefix,
      numberingFormat: settings.numberingFormat,
      date: quotationDate,
    });

    const calculated = calculateQuotation(req.body);
    const companySnapshot = buildCompanySnapshot(settings, req.body.companySnapshot);

    const quotation = new Quotation({
      ...req.body,
      ...calculated,
      quotationNumber,
      status: 'draft',
      revisionNumber: 0,
      quotationDate,
      validityDays,
      validUntilDate,
      companySnapshot,
      termsAndConditions:
        req.body.termsAndConditions?.length > 0
          ? req.body.termsAndConditions
          : settings.defaultTermsAndConditions,
      warranty: {
        serviceWarranty:
          req.body.warranty?.serviceWarranty || settings.defaultServiceWarranty || '',
        notes: req.body.warranty?.notes || settings.defaultWarrantyNotes || '',
      },
      payment: {
        ...calculated.payment,
        paymentTerms:
          calculated.payment.paymentTerms || settings.defaultPaymentTerms || '',
      },
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });

    quotation.rootQuotationId = quotation._id;
    await quotation.save();

    res.status(201).json({ success: true, data: quotation });
  } catch (err) {
    next(err);
  }
}

export async function updateQuotation(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      throw new AppError('Quotation not found.', 404);
    }
    assertQuotationAccess(quotation, req.user);
    if (quotation.status === 'finalized') {
      throw new AppError(
        'Finalized quotations are immutable. Create a new revision to make changes.',
        409
      );
    }

    const quotationDate = req.body.quotationDate
      ? new Date(req.body.quotationDate)
      : quotation.quotationDate;
    const validityDays = req.body.validityDays || quotation.validityDays;
    const validUntilDate = computeValidUntil(quotationDate, validityDays);
    const calculated = calculateQuotation(req.body);

    Object.assign(quotation, {
      ...req.body,
      ...calculated,
      quotationDate,
      validityDays,
      validUntilDate,
      companySnapshot: req.body.companySnapshot
        ? { ...quotation.companySnapshot.toObject(), ...req.body.companySnapshot }
        : quotation.companySnapshot,
      updatedBy: req.user._id,
    });

    await quotation.save();
    res.json({ success: true, data: quotation });
  } catch (err) {
    next(err);
  }
}

export async function deleteQuotation(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      throw new AppError('Quotation not found.', 404);
    }
    assertQuotationAccess(quotation, req.user);
    if (quotation.status === 'finalized') {
      throw new AppError('Finalized quotations cannot be deleted.', 409);
    }

    await quotation.deleteOne();
    res.json({ success: true, message: 'Draft quotation deleted.' });
  } catch (err) {
    next(err);
  }
}

export async function duplicateQuotation(req, res, next) {
  try {
    const source = await Quotation.findById(req.params.id);
    if (!source) {
      throw new AppError('Quotation not found.', 404);
    }

    const settings = await getOrCreateSettings();
    const quotationDate = new Date();
    const validityDays = source.validityDays || settings.defaultValidityDays || 15;
    const quotationNumber = await generateNextQuotationNumber({
      prefix: settings.quotationPrefix,
      numberingFormat: settings.numberingFormat,
      date: quotationDate,
    });

    const sourceObj = source.toObject();
    delete sourceObj._id;
    delete sourceObj.createdAt;
    delete sourceObj.updatedAt;
    delete sourceObj.finalizedAt;
    delete sourceObj.finalizedBy;

    const calculated = calculateQuotation(sourceObj);

    const copy = new Quotation({
      ...sourceObj,
      ...calculated,
      quotationNumber,
      status: 'draft',
      revisionNumber: 0,
      parentQuotationId: null,
      quotationDate,
      validityDays,
      validUntilDate: computeValidUntil(quotationDate, validityDays),
      companySnapshot: buildCompanySnapshot(settings),
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });
    copy.rootQuotationId = copy._id;
    await copy.save();

    res.status(201).json({ success: true, data: copy });
  } catch (err) {
    next(err);
  }
}

export async function finalizeQuotation(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      throw new AppError('Quotation not found.', 404);
    }
    assertQuotationAccess(quotation, req.user);
    if (quotation.status === 'finalized') {
      throw new AppError('Quotation is already finalized.', 409);
    }

    if (!quotation.companySnapshot?.companyName) {
      throw new AppError('Company name is required in Company Settings before finalizing.', 400);
    }
    if (!quotation.customer?.name || !quotation.customer?.mobile || !quotation.customer?.address) {
      throw new AppError('Complete customer details are required before finalizing.', 400);
    }
    if ((quotation.systemConfig?.calculatedCapacityKwp || 0) <= 0) {
      throw new AppError('Valid solar system capacity is required before finalizing.', 400);
    }
    if (!quotation.items || quotation.items.length === 0) {
      throw new AppError('Add at least one product or BOM item before finalizing.', 400);
    }

    const calculated = calculateQuotation(quotation.toObject());
    Object.assign(quotation, calculated);
    quotation.status = 'finalized';
    quotation.finalizedAt = new Date();
    quotation.finalizedBy = req.user._id;
    quotation.updatedBy = req.user._id;

    if (isCloudinaryConfigured()) {
      const pdfBuffer = await generateQuotationPdfBuffer(quotation.toObject());
      const uploaded = await uploadPdfToCloudinary(pdfBuffer, quotation.quotationNumber);
      if (uploaded) {
        quotation.pdfUrl = uploaded.url;
        quotation.pdfPublicId = uploaded.publicId;
      }
    }

    await quotation.save();

    await QuotationRevision.create({
      quotationId: quotation._id,
      rootQuotationId: quotation.rootQuotationId || quotation._id,
      revisionNumber: quotation.revisionNumber,
      quotationNumber: quotation.quotationNumber,
      reason: req.body?.reason || 'Finalized quotation snapshot',
      snapshot: quotation.toObject(),
      createdBy: req.user._id,
    });

    res.json({ success: true, data: quotation });
  } catch (err) {
    next(err);
  }
}

export async function createRevision(req, res, next) {
  try {
    const source = await Quotation.findById(req.params.id);
    if (!source) {
      throw new AppError('Quotation not found.', 404);
    }
    if (source.status !== 'finalized') {
      throw new AppError('Only finalized quotations can spawn a new revision. Edit the draft directly.', 400);
    }

    const rootId = source.rootQuotationId || source._id;
    const latest = await Quotation.findOne({ rootQuotationId: rootId }).sort({
      revisionNumber: -1,
    });
    const nextRev = (latest?.revisionNumber ?? source.revisionNumber ?? 0) + 1;
    const baseNumber = source.quotationNumber.replace(/-R\d+$/, '');
    const revisedNumber = `${baseNumber}-R${nextRev}`;

    const sourceObj = source.toObject();
    delete sourceObj._id;
    delete sourceObj.createdAt;
    delete sourceObj.updatedAt;
    delete sourceObj.finalizedAt;
    delete sourceObj.finalizedBy;

    const quotationDate = new Date();
    const draftRevision = new Quotation({
      ...sourceObj,
      quotationNumber: revisedNumber,
      status: 'draft',
      revisionNumber: nextRev,
      parentQuotationId: source._id,
      rootQuotationId: rootId,
      quotationDate,
      validUntilDate: computeValidUntil(quotationDate, sourceObj.validityDays),
      createdBy: req.user._id,
      updatedBy: req.user._id,
    });
    await draftRevision.save();

    res.status(201).json({ success: true, data: draftRevision });
  } catch (err) {
    next(err);
  }
}

export async function getRevisionHistory(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      throw new AppError('Quotation not found.', 404);
    }

    const rootId = quotation.rootQuotationId || quotation._id;
    const [revisions, versions] = await Promise.all([
      QuotationRevision.find({ rootQuotationId: rootId })
        .sort({ revisionNumber: -1, createdAt: -1 })
        .populate('createdBy', 'name email'),
      Quotation.find({ rootQuotationId: rootId })
        .sort({ revisionNumber: -1, createdAt: -1 })
        .select('quotationNumber status revisionNumber totals.totalQuotationAmount finalizedAt createdAt'),
    ]);

    res.json({ success: true, data: { revisions, versions } });
  } catch (err) {
    next(err);
  }
}

export async function renderQuotationPdf(req, res, next) {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      throw new AppError('Quotation not found.', 404);
    }
    assertQuotationAccess(quotation, req.user);

    let buffer = null;
    if (quotation.status === 'finalized' && quotation.pdfUrl) {
      const remoteRes = await fetch(quotation.pdfUrl);
      if (remoteRes.ok) {
        buffer = Buffer.from(await remoteRes.arrayBuffer());
      }
    }

    if (!buffer) {
      buffer = await generateQuotationPdfBuffer(quotation.toObject());
    }

    const safeFilename = `${quotation.quotationNumber.replace(/[^A-Za-z0-9_-]/g, '_')}.pdf`;
    const disposition = req.query.download === 'true' ? 'attachment' : 'inline';

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${safeFilename}"`);
    res.setHeader('Content-Length', buffer.length);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}
