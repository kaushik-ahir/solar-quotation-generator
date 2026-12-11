import mongoose from 'mongoose';

export const PRODUCT_CATEGORIES = [
  'Solar Panel',
  'Solar Inverter',
  'Solar Structure',
  'AC Cable',
  'DC Cable',
  'ACDB',
  'DCDB',
  'Earthing Kit',
  'Lightning Arrestor',
  'MC4 Connector',
  'Cable Accessories',
  'Other Materials',
];

export const CAPACITY_UNITS = ['W', 'Wp', 'kW', 'kWp', 'VA', 'kVA', 'Ah', 'N/A'];
export const MEASUREMENT_UNITS = [
  'Nos',
  'Set',
  'Meter',
  'Lot',
  'Unit',
  'Pair',
  'Kg',
  'Kit',
  'Combo',
];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    category: { type: String, required: true, enum: PRODUCT_CATEGORIES },
    brand: { type: String, required: true, trim: true, maxlength: 100 },
    modelNumber: { type: String, trim: true, default: '', maxlength: 100 },
    specification: { type: String, trim: true, default: '', maxlength: 1000 },
    capacity: { type: Number, min: 0, default: 0 },
    capacityUnit: { type: String, enum: CAPACITY_UNITS, default: 'N/A' },
    defaultPrice: { type: Number, required: true, min: 0, default: 0 },
    measurementUnit: { type: String, required: true, enum: MEASUREMENT_UNITS, default: 'Nos' },
    warrantyType: { type: String, trim: true, default: 'Manufacturer Warranty', maxlength: 120 },
    warrantyDuration: { type: String, trim: true, default: '', maxlength: 120 },
    productImageUrl: { type: String, default: '' },
    brandLogoUrl: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', brand: 'text', modelNumber: 'text', specification: 'text' });
productSchema.index({ category: 1, isActive: 1 });

export default mongoose.model('Product', productSchema);
