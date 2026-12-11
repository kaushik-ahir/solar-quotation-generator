import { calculateSolarCapacityKwp, checkSystemCompatibility, roundTo } from '../utils/capacity.js';
import { toIndianRupeesWords } from '../utils/amountInWords.js';

function toPaise(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round((num + Number.EPSILON) * 100);
}

function fromPaise(paise) {
  return roundTo(paise / 100, 2);
}

function normalizeCharge(charge) {
  const status = charge?.status === 'to_be_confirmed' ? 'to_be_confirmed' : 'confirmed';
  const rawAmount = Number(charge?.amount || 0);
  const amount = status === 'to_be_confirmed' ? 0 : Math.max(0, roundTo(rawAmount, 2));
  return {
    amount,
    status,
    note: charge?.note || '',
  };
}

/**
 * Compute authoritative solar capacity, line totals, charges, discount, GST,
 * subsidy separation, and Indian rupee words from a quotation payload.
 */
export function calculateQuotation(payload = {}) {
  const pricingMethod = payload.pricingMethod === 'itemwise' ? 'itemwise' : 'package';

  const systemConfig = payload.systemConfig || {};
  const calculatedCapacityKwp = calculateSolarCapacityKwp(
    systemConfig.panelWattageWp,
    systemConfig.panelQuantity
  );
  const compatibilityWarnings = checkSystemCompatibility({
    systemType: systemConfig.systemType,
    panelWattageWp: systemConfig.panelWattageWp,
    panelQuantity: systemConfig.panelQuantity,
    inverterCapacityKw: systemConfig.inverterCapacityKw,
    inverterCategoryHint: systemConfig.inverterSnapshot?.specification || '',
  });

  const rawItems = Array.isArray(payload.items) ? payload.items : [];
  let additionalItemsPaise = 0;
  let itemWisePaise = 0;

  const normalizedItems = rawItems.map((item, idx) => {
    const quantity = Math.max(0, roundTo(Number(item.quantity || 0), 3));
    const unitPrice = Math.max(0, roundTo(Number(item.unitPrice || 0), 2));
    const lineTotalPaise = Math.round(quantity * toPaise(unitPrice));
    const lineTotal = fromPaise(lineTotalPaise);
    const packageClassification =
      item.packageClassification === 'additional' ? 'additional' : 'included';

    if (pricingMethod === 'package') {
      if (packageClassification === 'additional') {
        additionalItemsPaise += lineTotalPaise;
      }
    } else {
      itemWisePaise += lineTotalPaise;
    }

    return {
      ...item,
      quantity,
      unitPrice,
      lineTotal,
      packageClassification,
      sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : idx,
    };
  });

  const basePackagePrice =
    pricingMethod === 'package'
      ? Math.max(0, roundTo(Number(payload.packageSnapshot?.packagePrice || 0), 2))
      : 0;
  const basePackagePaise = toPaise(basePackagePrice);

  const packageOrItemsPaise =
    pricingMethod === 'package' ? basePackagePaise + additionalItemsPaise : itemWisePaise;

  const rawCharges = payload.charges || {};
  const structure = normalizeCharge(rawCharges.structure);
  const installation = normalizeCharge(rawCharges.installation);
  const transportation = normalizeCharge(rawCharges.transportation);
  const elcb = normalizeCharge(rawCharges.elcb);
  const meter = normalizeCharge(rawCharges.meter);

  const customCharges = Array.isArray(rawCharges.customCharges)
    ? rawCharges.customCharges
        .filter((c) => c && (c.label || Number(c.amount) > 0 || c.status === 'to_be_confirmed'))
        .map((c) => ({
          label: String(c.label || 'Additional Charge').trim(),
          ...normalizeCharge(c),
        }))
    : [];

  const allCharges = [structure, installation, transportation, elcb, meter, ...customCharges];
  const hasTbcCharges = allCharges.some((c) => c.status === 'to_be_confirmed');
  const chargesTotalPaise = allCharges.reduce(
    (sum, c) => sum + (c.status === 'confirmed' ? toPaise(c.amount) : 0),
    0
  );

  const subtotalBeforeDiscountPaise = packageOrItemsPaise + chargesTotalPaise;

  const rawDiscount = payload.discount || {};
  const discountType = rawDiscount.type === 'percentage' ? 'percentage' : 'fixed';
  const rawDiscountValue = Math.max(0, roundTo(Number(rawDiscount.value || 0), 2));
  let discountPaise = 0;

  if (discountType === 'percentage') {
    const cappedPct = Math.min(100, rawDiscountValue);
    discountPaise = Math.round((subtotalBeforeDiscountPaise * cappedPct) / 100);
  } else {
    discountPaise = Math.min(subtotalBeforeDiscountPaise, toPaise(rawDiscountValue));
  }

  const taxableAmountPaise = Math.max(0, subtotalBeforeDiscountPaise - discountPaise);

  const rawTax = payload.tax || {};
  const taxEnabled = Boolean(rawTax.enabled);
  const ratePercentage = taxEnabled
    ? Math.min(100, Math.max(0, roundTo(Number(rawTax.ratePercentage || 0), 2)))
    : 0;
  const gstPaise = taxEnabled ? Math.round((taxableAmountPaise * ratePercentage) / 100) : 0;

  const totalQuotationPaise = taxableAmountPaise + gstPaise;
  const totalQuotationAmount = fromPaise(totalQuotationPaise);

  const rawPayment = payload.payment || {};
  const arrangement = rawPayment.arrangement === 'custom' ? 'custom' : 'full';
  const agreedPayableAmount =
    arrangement === 'custom'
      ? Math.max(0, roundTo(Number(rawPayment.agreedPayableAmount ?? totalQuotationAmount), 2))
      : totalQuotationAmount;

  const rawSubsidy = payload.subsidy || {};
  const estimatedSubsidy = Math.max(0, roundTo(Number(rawSubsidy.estimatedAmount || 0), 2));
  const estimatedSubsidyPaise = toPaise(estimatedSubsidy);
  const estimatedNetCostAfterSubsidy = fromPaise(
    Math.max(0, totalQuotationPaise - estimatedSubsidyPaise)
  );

  return {
    systemConfig: {
      ...systemConfig,
      calculatedCapacityKwp,
      compatibilityWarnings,
    },
    items: normalizedItems,
    packageSnapshot: {
      ...(payload.packageSnapshot || {}),
      packagePrice:
        pricingMethod === 'package'
          ? basePackagePrice
          : Number(payload.packageSnapshot?.packagePrice || 0),
    },
    charges: {
      structure,
      installation,
      transportation,
      elcb,
      meter,
      customCharges,
    },
    discount: {
      type: discountType,
      value: discountType === 'percentage' ? Math.min(100, rawDiscountValue) : rawDiscountValue,
      calculatedAmount: fromPaise(discountPaise),
    },
    tax: {
      enabled: taxEnabled,
      ratePercentage,
      mode: taxEnabled ? 'exclusive' : 'none',
      calculatedAmount: fromPaise(gstPaise),
    },
    subsidy: {
      estimatedAmount: estimatedSubsidy,
      note: rawSubsidy.note || 'Estimated subsidy only; subject to government portal eligibility & approval.',
      isVerified: false,
    },
    payment: {
      arrangement,
      agreedPayableAmount,
      paymentTerms: rawPayment.paymentTerms || '',
    },
    totals: {
      basePackageAmount: basePackagePrice,
      additionalItemsTotal: fromPaise(additionalItemsPaise),
      packageOrItemsSubtotal: fromPaise(packageOrItemsPaise),
      chargesTotal: fromPaise(chargesTotalPaise),
      subtotalBeforeDiscount: fromPaise(subtotalBeforeDiscountPaise),
      discountAmount: fromPaise(discountPaise),
      taxableAmount: fromPaise(taxableAmountPaise),
      gstAmount: fromPaise(gstPaise),
      totalQuotationAmount,
      customerPayableAmount: agreedPayableAmount,
      estimatedSubsidy,
      estimatedNetCostAfterSubsidy,
      hasTbcCharges,
      amountInWords: toIndianRupeesWords(totalQuotationAmount),
    },
  };
}
