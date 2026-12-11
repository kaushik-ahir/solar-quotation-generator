import { describe, expect, it } from 'vitest';
import { calculateSolarCapacityKwp, checkSystemCompatibility } from '../../utils/capacity.js';
import { toIndianRupeesWords } from '../../utils/amountInWords.js';
import { calculateQuotation } from '../../services/calculationService.js';

describe('Solar Capacity & Compatibility', () => {
  it('calculates 2.18 kWp for 4 x 545 Wp panels', () => {
    expect(calculateSolarCapacityKwp(545, 4)).toBe(2.18);
  });

  it('returns 0 for invalid or non-positive inputs', () => {
    expect(calculateSolarCapacityKwp(0, 4)).toBe(0);
    expect(calculateSolarCapacityKwp(545, -1)).toBe(0);
  });

  it('emits advisory warnings only for extreme DC/AC ratios without forcing 1:1', () => {
    // Normal slightly oversized array: no warning
    expect(
      checkSystemCompatibility({
        systemType: 'On-Grid',
        panelWattageWp: 545,
        panelQuantity: 4,
        inverterCapacityKw: 2.2,
      })
    ).toEqual([]);

    // Extreme DC/AC ratio > 1.45: warns
    const warnings = checkSystemCompatibility({
      systemType: 'On-Grid',
      panelWattageWp: 545,
      panelQuantity: 10,
      inverterCapacityKw: 3,
    });
    expect(warnings.length).toBe(1);
  });
});

describe('Amount in Words (INR)', () => {
  it('formats 115480 into Indian Rupee words', () => {
    expect(toIndianRupeesWords(115480)).toBe(
      'Rupees One Lakh Fifteen Thousand Four Hundred Eighty Only'
    );
  });

  it('handles paise and zero cleanly', () => {
    expect(toIndianRupeesWords(0)).toBe('Rupees Zero Only');
    expect(toIndianRupeesWords(1000.5)).toBe('Rupees One Thousand and Fifty Paise Only');
  });
});

describe('Quotation Calculation Engine', () => {
  it('reproduces reference PDF figures accurately in Package mode without double-counting', () => {
    const result = calculateQuotation({
      pricingMethod: 'package',
      systemConfig: {
        systemType: 'On-Grid',
        panelWattageWp: 545,
        panelQuantity: 4,
        inverterCapacityKw: 2.2,
      },
      packageSnapshot: { packagePrice: 99980 },
      items: [
        { name: 'Waaree 545Wp', quantity: 4, unitPrice: 13500, packageClassification: 'included' },
        { name: 'Solaryaan 2.2kW', quantity: 1, unitPrice: 22000, packageClassification: 'included' },
      ],
      charges: {
        structure: { amount: 15500, status: 'confirmed' },
        elcb: { amount: 5000, status: 'to_be_confirmed' },
      },
      subsidy: { estimatedAmount: 96480 },
      payment: { arrangement: 'full' },
    });

    expect(result.systemConfig.calculatedCapacityKwp).toBe(2.18);
    expect(result.totals.basePackageAmount).toBe(99980);
    expect(result.totals.additionalItemsTotal).toBe(0);
    expect(result.totals.chargesTotal).toBe(15500);
    expect(result.totals.subtotalBeforeDiscount).toBe(115480);
    expect(result.totals.totalQuotationAmount).toBe(115480);
    // Subsidy must NEVER be subtracted from Customer Payable Amount
    expect(result.totals.customerPayableAmount).toBe(115480);
    expect(result.totals.estimatedSubsidy).toBe(96480);
    expect(result.totals.estimatedNetCostAfterSubsidy).toBe(19000);
    expect(result.totals.hasTbcCharges).toBe(true);
  });

  it('adds additional-classified items on top of package price in Package mode', () => {
    const result = calculateQuotation({
      pricingMethod: 'package',
      systemConfig: { systemType: 'On-Grid', panelWattageWp: 545, panelQuantity: 4 },
      packageSnapshot: { packagePrice: 99980 },
      items: [
        { name: 'Panel', quantity: 4, unitPrice: 13500, packageClassification: 'included' },
        { name: 'Extra Cable', quantity: 10, unitPrice: 100, packageClassification: 'additional' },
      ],
    });
    expect(result.totals.additionalItemsTotal).toBe(1000);
    expect(result.totals.totalQuotationAmount).toBe(100980);
  });

  it('ignores packagePrice completely in Item-wise mode and applies discount before GST', () => {
    const result = calculateQuotation({
      pricingMethod: 'itemwise',
      systemConfig: { systemType: 'On-Grid', panelWattageWp: 545, panelQuantity: 4 },
      packageSnapshot: { packagePrice: 99980 },
      items: [
        { name: 'Panel', quantity: 4, unitPrice: 15000, packageClassification: 'included' },
        { name: 'Inverter', quantity: 1, unitPrice: 25000, packageClassification: 'included' },
      ],
      charges: {
        structure: { amount: 15000, status: 'confirmed' },
      },
      discount: { type: 'percentage', value: 10 },
      tax: { enabled: true, ratePercentage: 12 },
    });

    // Items = 60,000 + 25,000 = 85,000; Charges = 15,000; Subtotal = 100,000
    // Discount 10% = 10,000; Taxable = 90,000; GST 12% = 10,800; Total = 100,800
    expect(result.totals.packageOrItemsSubtotal).toBe(85000);
    expect(result.totals.subtotalBeforeDiscount).toBe(100000);
    expect(result.totals.discountAmount).toBe(10000);
    expect(result.totals.taxableAmount).toBe(90000);
    expect(result.totals.gstAmount).toBe(10800);
    expect(result.totals.totalQuotationAmount).toBe(100800);
  });

  it('caps fixed discount so totals never become negative', () => {
    const result = calculateQuotation({
      pricingMethod: 'package',
      systemConfig: { systemType: 'On-Grid', panelWattageWp: 500, panelQuantity: 2 },
      packageSnapshot: { packagePrice: 50000 },
      discount: { type: 'fixed', value: 90000 },
    });
    expect(result.totals.discountAmount).toBe(50000);
    expect(result.totals.totalQuotationAmount).toBe(0);
  });
});
