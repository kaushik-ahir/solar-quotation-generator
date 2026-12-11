import mongoose from 'mongoose';

const quotationRevisionSchema = new mongoose.Schema(
  {
    quotationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      required: true,
      index: true,
    },
    rootQuotationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Quotation',
      required: true,
      index: true,
    },
    revisionNumber: { type: Number, required: true, min: 0 },
    quotationNumber: { type: String, required: true, trim: true },
    reason: { type: String, trim: true, default: 'Finalized quotation snapshot' },
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

quotationRevisionSchema.index({ rootQuotationId: 1, revisionNumber: 1 });

export default mongoose.model('QuotationRevision', quotationRevisionSchema);
