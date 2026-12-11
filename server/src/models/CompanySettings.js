import mongoose from 'mongoose';

const companySettingsSchema = new mongoose.Schema(
  {
    singletonKey: { type: String, default: 'default', unique: true },
    companyName: { type: String, required: true, trim: true, default: 'Solar Energy Systems' },
    companyLogoUrl: { type: String, default: '' },
    address: { type: String, trim: true, default: '' },
    contactNumber: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    gstin: { type: String, trim: true, uppercase: true, default: '' },
    bankName: { type: String, trim: true, default: '' },
    accountHolderName: { type: String, trim: true, default: '' },
    accountNumber: { type: String, trim: true, default: '' },
    ifscCode: { type: String, trim: true, uppercase: true, default: '' },
    branch: { type: String, trim: true, default: '' },
    authorizedSignatureUrl: { type: String, default: '' },
    authorizedSignatoryName: { type: String, trim: true, default: 'Authorized Signatory' },
    // Quotation defaults (Screen 3 + Section 9)
    quotationPrefix: { type: String, trim: true, uppercase: true, default: 'PES' },
    numberingFormat: { type: String, trim: true, default: '{PREFIX}-{YYYY}-{SEQ}' },
    defaultValidityDays: { type: Number, min: 1, max: 365, default: 15 },
    currency: { type: String, default: 'INR' },
    defaultPricingMethod: { type: String, enum: ['package', 'itemwise'], default: 'package' },
    defaultTermsAndConditions: {
      type: [String],
      default: [
        'Quotation validity is 15 days from the date of issue.',
        'Any government subsidy mentioned is an estimate only and subject to DISCOM/portal eligibility and approval.',
        'Net metering, DISCOM charges, or civil work not explicitly included are payable as per actuals.',
        'Goods once dispatched will remain under standard manufacturer warranty terms.',
      ],
    },
    defaultServiceWarranty: { type: String, trim: true, default: '5 Years Free Service & Maintenance' },
    defaultWarrantyNotes: {
      type: String,
      trim: true,
      default: 'Manufacturer performance and product warranties apply as per Bill of Materials.',
    },
    defaultPaymentTerms: {
      type: String,
      trim: true,
      default: '50% advance with order confirmation, 40% before material dispatch, 10% on commissioning.',
    },
    defaultGstEnabled: { type: Boolean, default: false },
    defaultGstRate: { type: Number, min: 0, max: 100, default: 0 },
    // PDF display defaults
    pdfHeaderAppearance: { type: String, enum: ['standard', 'compact'], default: 'standard' },
    showLogo: { type: Boolean, default: true },
    showBankDetails: { type: Boolean, default: true },
    showSignature: { type: Boolean, default: true },
    showItemWisePrices: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('CompanySettings', companySettingsSchema);
