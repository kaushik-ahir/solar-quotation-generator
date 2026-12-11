import { z } from 'zod';
import { CAPACITY_UNITS, MEASUREMENT_UNITS, PRODUCT_CATEGORIES } from '../models/Product.js';

export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional().default(false),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(100, 'Password is too long'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Enter a valid email address').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(100, 'Password is too long'),
});

export const createUserSchema = z.object({
  name: z.string().min(2, 'Name is required').max(100),
  email: z.string().email('Enter a valid email address').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(100),
  role: z.enum(['admin', 'user']).optional().default('user'),
});

export const companySettingsSchema = z.object({
  companyName: z.string().min(2, 'Company name is required').max(160),
  address: z.string().max(500).optional().default(''),
  contactNumber: z.string().max(40).optional().default(''),
  email: z.union([z.string().email('Invalid company email'), z.literal('')]).optional().default(''),
  gstin: z.string().max(20).optional().default(''),
  bankName: z.string().max(120).optional().default(''),
  accountHolderName: z.string().max(160).optional().default(''),
  accountNumber: z.string().max(40).optional().default(''),
  ifscCode: z.string().max(20).optional().default(''),
  branch: z.string().max(120).optional().default(''),
  authorizedSignatoryName: z.string().max(120).optional().default('Authorized Signatory'),
  quotationPrefix: z
    .string()
    .min(1, 'Quotation prefix is required')
    .max(15)
    .regex(/^[A-Za-z0-9_-]+$/, 'Prefix may only contain letters, numbers, - and _'),
  numberingFormat: z.string().min(5).max(60).optional().default('{PREFIX}-{YYYY}-{SEQ}'),
  defaultValidityDays: z.coerce.number().int().min(1).max(365),
  currency: z.string().default('INR'),
  defaultPricingMethod: z.enum(['package', 'itemwise']).default('package'),
  defaultTermsAndConditions: z.array(z.string().min(1)).optional().default([]),
  defaultServiceWarranty: z.string().max(240).optional().default(''),
  defaultWarrantyNotes: z.string().max(500).optional().default(''),
  defaultPaymentTerms: z.string().max(500).optional().default(''),
  defaultGstEnabled: z.boolean().optional().default(false),
  defaultGstRate: z.coerce.number().min(0).max(100).optional().default(0),
  pdfHeaderAppearance: z.enum(['standard', 'compact']).optional().default('standard'),
  showLogo: z.boolean().optional().default(true),
  showBankDetails: z.boolean().optional().default(true),
  showSignature: z.boolean().optional().default(true),
  showItemWisePrices: z.boolean().optional().default(true),
});

export const productSchema = z.object({
  name: z.string().min(2, 'Product name is required').max(160),
  category: z.enum(PRODUCT_CATEGORIES),
  brand: z.string().min(1, 'Brand is required').max(100),
  modelNumber: z.string().max(100).optional().default(''),
  specification: z.string().max(1000).optional().default(''),
  capacity: z.coerce.number().min(0).optional().default(0),
  capacityUnit: z.enum(CAPACITY_UNITS).optional().default('N/A'),
  defaultPrice: z.coerce.number().min(0, 'Default price cannot be negative'),
  measurementUnit: z.enum(MEASUREMENT_UNITS).default('Nos'),
  warrantyType: z.string().max(120).optional().default('Manufacturer Warranty'),
  warrantyDuration: z.string().max(120).optional().default(''),
  productImageUrl: z.string().optional().default(''),
  brandLogoUrl: z.string().optional().default(''),
  isActive: z.boolean().optional().default(true),
});

export const packageSchema = z.object({
  name: z.string().min(2, 'Package name is required').max(160),
  systemType: z.enum(['On-Grid', 'Off-Grid', 'Hybrid']),
  defaultPanelId: z.string().min(1, 'Default solar panel is required'),
  panelQuantity: z.coerce.number().int().min(1, 'Panel quantity must be at least 1'),
  defaultInverterId: z.string().min(1, 'Default solar inverter is required'),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().positive('Item quantity must be positive'),
        pricingClassification: z.enum(['included', 'additional']).default('included'),
      })
    )
    .optional()
    .default([]),
  packagePrice: z.coerce.number().min(0, 'Package price cannot be negative'),
  defaultWarranty: z.string().max(240).optional().default(''),
  description: z.string().max(1000).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

const chargeSchema = z.object({
  amount: z.coerce.number().min(0, 'Charge cannot be negative').optional().default(0),
  status: z.enum(['confirmed', 'to_be_confirmed']).optional().default('confirmed'),
  note: z.string().max(200).optional().default(''),
});

const quotationItemInputSchema = z.object({
  productId: z.string().nullable().optional().default(null),
  name: z.string().min(1, 'Product name is required').max(160),
  category: z.enum(PRODUCT_CATEGORIES).optional().default('Other Materials'),
  brand: z.string().max(100).optional().default(''),
  modelNumber: z.string().max(100).optional().default(''),
  specification: z.string().max(1000).optional().default(''),
  capacity: z.coerce.number().min(0).optional().default(0),
  capacityUnit: z.enum(CAPACITY_UNITS).optional().default('N/A'),
  measurementUnit: z.enum(MEASUREMENT_UNITS).optional().default('Nos'),
  quantity: z.coerce.number().min(0, 'Quantity cannot be negative'),
  quantityDisplayText: z.string().max(60).optional().default(''),
  unitPrice: z.coerce.number().min(0, 'Unit price cannot be negative').optional().default(0),
  packageClassification: z.enum(['included', 'additional']).optional().default('included'),
  warrantyType: z.string().max(120).optional().default(''),
  warrantyDuration: z.string().max(120).optional().default(''),
  brandLogoUrl: z.string().optional().default(''),
  productImageUrl: z.string().optional().default(''),
  isCustom: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().optional().default(0),
});

export const quotationInputSchema = z.object({
  quotationDate: z.coerce.date().optional(),
  validityDays: z.coerce.number().int().min(1).max(365).optional(),
  customer: z.object({
    name: z.string().min(2, 'Customer name is required').max(160),
    mobile: z
      .string()
      .regex(/^[0-9+\-\s]{7,20}$/, 'Enter a valid mobile number (7-20 digits)'),
    address: z.string().min(3, 'Customer address is required').max(500),
    installationAddress: z.string().max(500).optional().default(''),
    notes: z.string().max(1000).optional().default(''),
  }),
  systemConfig: z.object({
    systemType: z.enum(['On-Grid', 'Off-Grid', 'Hybrid']),
    panelProductId: z.string().nullable().optional().default(null),
    panelSnapshot: z
      .object({
        name: z.string().optional().default(''),
        brand: z.string().optional().default(''),
        modelNumber: z.string().optional().default(''),
        specification: z.string().optional().default(''),
        warrantyDuration: z.string().optional().default(''),
        brandLogoUrl: z.string().optional().default(''),
      })
      .optional()
      .default({}),
    panelWattageWp: z.coerce.number().positive('Panel wattage must be positive'),
    panelQuantity: z.coerce.number().int().min(1, 'Panel quantity must be a positive integer'),
    inverterProductId: z.string().nullable().optional().default(null),
    inverterSnapshot: z
      .object({
        name: z.string().optional().default(''),
        brand: z.string().optional().default(''),
        modelNumber: z.string().optional().default(''),
        specification: z.string().optional().default(''),
        warrantyDuration: z.string().optional().default(''),
        brandLogoUrl: z.string().optional().default(''),
      })
      .optional()
      .default({}),
    inverterCapacityKw: z.coerce.number().min(0).optional().default(0),
  }),
  pricingMethod: z.enum(['package', 'itemwise']),
  showItemWisePrices: z.boolean().optional().default(true),
  packageSnapshot: z
    .object({
      sourcePackageId: z.string().nullable().optional().default(null),
      name: z.string().max(160).optional().default(''),
      packagePrice: z.coerce.number().min(0).optional().default(0),
      description: z.string().max(1000).optional().default(''),
      isCustomPackage: z.boolean().optional().default(false),
    })
    .optional()
    .default({}),
  items: z.array(quotationItemInputSchema).optional().default([]),
  charges: z
    .object({
      structure: chargeSchema.optional().default({}),
      installation: chargeSchema.optional().default({}),
      transportation: chargeSchema.optional().default({}),
      elcb: chargeSchema.optional().default({}),
      meter: chargeSchema.optional().default({}),
      customCharges: z
        .array(
          chargeSchema.extend({
            label: z.string().min(1, 'Custom charge label is required').max(120),
          })
        )
        .optional()
        .default([]),
    })
    .optional()
    .default({}),
  discount: z
    .object({
      type: z.enum(['fixed', 'percentage']).default('fixed'),
      value: z.coerce.number().min(0).default(0),
    })
    .optional()
    .default({ type: 'fixed', value: 0 }),
  tax: z
    .object({
      enabled: z.boolean().default(false),
      ratePercentage: z.coerce.number().min(0).max(100).default(0),
    })
    .optional()
    .default({ enabled: false, ratePercentage: 0 }),
  subsidy: z
    .object({
      estimatedAmount: z.coerce.number().min(0).default(0),
      note: z.string().max(300).optional().default(''),
    })
    .optional()
    .default({ estimatedAmount: 0, note: '' }),
  payment: z
    .object({
      arrangement: z.enum(['full', 'custom']).default('full'),
      agreedPayableAmount: z.coerce.number().min(0).optional(),
      paymentTerms: z.string().max(500).optional().default(''),
    })
    .optional()
    .default({ arrangement: 'full' }),
  warranty: z
    .object({
      serviceWarranty: z.string().max(240).optional().default(''),
      notes: z.string().max(500).optional().default(''),
    })
    .optional()
    .default({}),
  termsAndConditions: z.array(z.string()).optional().default([]),
  additionalNotes: z.string().max(1000).optional().default(''),
  companySnapshot: z.record(z.any()).optional(),
});
