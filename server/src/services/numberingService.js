import QuotationSequence from '../models/QuotationSequence.js';

/**
 * Atomically generate the next unique quotation number using a MongoDB counter.
 */
export async function generateNextQuotationNumber({
  prefix = 'PES',
  numberingFormat = '{PREFIX}-{YYYY}-{SEQ}',
  date = new Date(),
} = {}) {
  const cleanPrefix = String(prefix || 'PES')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '') || 'PES';
  const year = new Date(date).getFullYear();

  const sequenceDoc = await QuotationSequence.findOneAndUpdate(
    { prefix: cleanPrefix, year },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const paddedSeq = String(sequenceDoc.seq).padStart(4, '0');
  const format = numberingFormat || '{PREFIX}-{YYYY}-{SEQ}';

  return format
    .replace('{PREFIX}', cleanPrefix)
    .replace('{YYYY}', String(year))
    .replace('{YY}', String(year).slice(-2))
    .replace('{SEQ}', paddedSeq);
}
