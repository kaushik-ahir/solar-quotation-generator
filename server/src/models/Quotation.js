import mongoose from 'mongoose';
import { CAPACITY_UNITS, MEASUREMENT_UNITS, PRODUCT_CATEGORIES } from './Product.js';

const chargeItemSchema = new mongoose.Schema(
  {
    amount: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ['confirmed', 'to_be_confirmed'],
      default: 'confirmed',
    },
    note: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const customChargeSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true, maxlength: 120 },
    amount: { type: Number, min: 0, default: 0 },
    status: {
      type: String,
      enum: ['confirmed', 'to_be_confirmed'],
      default: 'confirmed',
    },
    note: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const quotationItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, enum: PRODUCT_CATEGORIES, default: 'Other Materials' },
    brand: { type: String, trim: true, default: '' },
    modelNumber: { type: String, trim: true, default: '' },
    specification: { type: String, trim: true, default: '' },
    capacity: { type: Number, min: 0, default: 0 },
    capacityUnit: { type: String, enum: CAPACITY_UNITS, default: 'N/A' },
    measurementUnit: { type: String, enum: MEASUREMENT_UNITS, default: 'Nos' },
    quantity: { type: Number, required: true, min: 0, default: 1 },
    quantityDisplayText: { type: String, trim: true, default: '' },
    unitPrice: { type: Number, min: 0, default: 0 },
    lineTotal: { type: Number, min: 0, default: 0 },
    packageClassification: {
      type: String,
      enum: ['included', 'additional'],
      default: 'included',
    },
    warrantyType: { type: String, trim: true, default: '' },
    warrantyDuration: { type: String, trim: true, default: '' },
    brandLogoUrl: { type: String, default: '' },
    productImageUrl: { type: String, default: '' },
    isCustom: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: false }
);

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: { type: String, required: true, unique: true, trim: true },
    status: { type: String, enum: ['draft', 'finalized'], default: 'draft' },
    revisionNumber: { type: Number, default: 0, min: 0 },
    parentQuotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', default: null },
    rootQuotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', default: null },

    quotationDate: { type: Date, required: true, default: Date.now },
    validityDays: { type: Number, required: true, min: 1, max: 365, default: 15 },
    validUntilDate: { type: Date, required: true },

    companySnapshot: {
      companyName: { type: String, required: true, trim: true },
      companyLogoUrl: { type: String, default: '' },
      address: { type: String, default: '' },
      contactNumber: { type: String, default: '' },
      email: { type: String, default: '' },
      gstin: { type: String, default: '' },
      bankName: { type: String, default: '' },
      accountHolderName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      branch: { type: String, default: '' },
      authorizedSignatureUrl: { type: String, default: '' },
      authorizedSignatoryName: { type: String, default: '' },
      pdfHeaderAppearance: { type: String, enum: ['standard', 'compact'], default: 'standard' },
      showLogo: { type: Boolean, default: true },
      showBankDetails: { type: Boolean, default: true },
      showSignature: { type: Boolean, default: true },
    },

    customer: {
      name: { type: String, required: true, trim: true, maxlength: 160 },
      mobile: { type: String, required: true, trim: true, maxlength: 20 },
      address: { type: String, required: true, trim: true, maxlength: 500 },
      installationAddress: { type: String, trim: true, default: '', maxlength: 500 },
      notes: { type: String, trim: true, default: '', maxlength: 1000 },
    },

    systemConfig: {
      systemType: {
        type: String,
        enum: ['On-Grid', 'Off-Grid', 'Hybrid'],
        required: true,
        default: 'On-Grid',
      },
      panelProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
      panelSnapshot: {
        name: { type: String, default: '' },
        brand: { type: String, default: '' },
        modelNumber: { type: String, default: '' },
        specification: { type: String, default: '' },
        warrantyDuration: { type: String, default: '' },
        brandLogoUrl: { type: String, default: '' },
      },
      panelWattageWp: { type: Number, required: true, min: 1 },
      panelQuantity: { type: Number, required: true, min: 1 },
      inverterProductId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
      inverterSnapshot: {
        name: { type: String, default: '' },
        brand: { type: String, default: '' },
        modelNumber: { type: String, default: '' },
        specification: { type: String, default: '' },
        warrantyDuration: { type: String, default: '' },
        brandLogoUrl: { type: String, default: '' },
      },
      inverterCapacityKw: { type: Number, min: 0, default: 0 },
      calculatedCapacityKwp: { type: Number, required: true, min: 0 },
      compatibilityWarnings: { type: [String], default: [] },
    },

    pricingMethod: { type: String, enum: ['package', 'itemwise'], required: true, default: 'package' },
    showItemWisePrices: { type: Boolean, default: true },

    packageSnapshot: {
      sourcePackageId: { type: mongoose.Schema.Types.ObjectId, ref: 'SolarPackage', default: null },
      name: { type: String, trim: true, default: '' },
      packagePrice: { type: Number, min: 0, default: 0 },
      description: { type: String, trim: true, default: '' },
      isCustomPackage: { type: Boolean, default: false },
    },

    items: { type: [quotationItemSchema], default: [] },

    charges: {
      structure: { type: chargeItemSchema, default: () => ({ amount: 0, status: 'confirmed' }) },
      installation: { type: chargeItemSchema, default: () => ({ amount: 0, status: 'confirmed' }) },
      transportation: { type: chargeItemSchema, default: () => ({ amount: 0, status: 'confirmed' }) },
      elcb: { type: chargeItemSchema, default: () => ({ amount: 0, status: 'confirmed' }) },
      meter: { type: chargeItemSchema, default: () => ({ amount: 0, status: 'confirmed' }) },
      customCharges: { type: [customChargeSchema], default: [] },
    },

    discount: {
      type: { type: String, enum: ['fixed', 'percentage'], default: 'fixed' },
      value: { type: Number, min: 0, default: 0 },
      calculatedAmount: { type: Number, min: 0, default: 0 },
    },

    tax: {
      enabled: { type: Boolean, default: false },
      ratePercentage: { type: Number, min: 0, max: 100, default: 0 },
      mode: { type: String, enum: ['exclusive', 'none'], default: 'none' },
      calculatedAmount: { type: Number, min: 0, default: 0 },
    },

    subsidy: {
      estimatedAmount: { type: Number, min: 0, default: 0 },
      note: { type: String, trim: true, default: '' },
      isVerified: { type: Boolean, default: false },
    },

    payment: {
      arrangement: { type: String, enum: ['full', 'custom'], default: 'full' },
      agreedPayableAmount: { type: Number, min: 0, default: 0 },
      paymentTerms: { type: String, trim: true, default: '' },
    },

    warranty: {
      serviceWarranty: { type: String, trim: true, default: '' },
      notes: { type: String, trim: true, default: '' },
    },

    termsAndConditions: { type: [String], default: [] },
    additionalNotes: { type: String, trim: true, default: '' },

    totals: {
      basePackageAmount: { type: Number, min: 0, default: 0 },
      additionalItemsTotal: { type: Number, min: 0, default: 0 },
      packageOrItemsSubtotal: { type: Number, min: 0, default: 0 },
      chargesTotal: { type: Number, min: 0, default: 0 },
      subtotalBeforeDiscount: { type: Number, min: 0, default: 0 },
      discountAmount: { type: Number, min: 0, default: 0 },
      taxableAmount: { type: Number, min: 0, default: 0 },
      gstAmount: { type: Number, min: 0, default: 0 },
      totalQuotationAmount: { type: Number, min: 0, default: 0 },
      customerPayableAmount: { type: Number, min: 0, default: 0 },
      estimatedSubsidy: { type: Number, min: 0, default: 0 },
      estimatedNetCostAfterSubsidy: { type: Number, min: 0, default: 0 },
      hasTbcCharges: { type: Boolean, default: false },
      amountInWords: { type: String, default: '' },
    },

    finalizedAt: { type: Date, default: null },
    finalizedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    pdfUrl: { type: String, default: '' },
    pdfPublicId: { type: String, default: '' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

quotationSchema.index({ status: 1, createdAt: -1 });
quotationSchema.index({ 'customer.name': 'text', 'customer.mobile': 'text', quotationNumber: 'text' });

export default mongoose.model('Quotation', quotationSchema);
