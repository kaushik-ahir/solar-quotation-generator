import mongoose from 'mongoose';

const packageItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 0.001, default: 1 },
    pricingClassification: {
      type: String,
      enum: ['included', 'additional'],
      default: 'included',
    },
  },
  { _id: false }
);

const solarPackageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    systemType: { type: String, required: true, enum: ['On-Grid', 'Off-Grid', 'Hybrid'] },
    defaultPanelId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    panelQuantity: { type: Number, required: true, min: 1 },
    calculatedCapacityKwp: { type: Number, required: true, min: 0 },
    defaultInverterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    items: { type: [packageItemSchema], default: [] },
    packagePrice: { type: Number, required: true, min: 0 },
    defaultWarranty: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '', maxlength: 1000 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

solarPackageSchema.index({ isActive: 1, systemType: 1 });

export default mongoose.model('SolarPackage', solarPackageSchema);
