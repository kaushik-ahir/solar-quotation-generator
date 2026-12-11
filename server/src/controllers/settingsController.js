import CompanySettings from '../models/CompanySettings.js';
import AppError from '../utils/AppError.js';

/**
 * Retrieve singleton company & quotation defaults, creating default settings if absent.
 */
export async function getOrCreateSettings() {
  let settings = await CompanySettings.findOne({ singletonKey: 'default' });
  if (!settings) {
    settings = await CompanySettings.create({ singletonKey: 'default' });
  }
  return settings;
}

export async function getSettings(req, res, next) {
  try {
    const settings = await getOrCreateSettings();
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const settings = await getOrCreateSettings();
    Object.assign(settings, req.body);
    await settings.save();
    res.json({ success: true, data: settings });
  } catch (err) {
    next(err);
  }
}

export async function uploadSettingsMedia(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('Please choose an image file to upload.', 400);
    }

    const field = req.params.type === 'signature' ? 'authorizedSignatureUrl' : 'companyLogoUrl';
    const relativeUrl = `/uploads/company/${req.file.filename}`;

    const settings = await getOrCreateSettings();
    settings[field] = relativeUrl;
    await settings.save();

    res.json({
      success: true,
      data: {
        field,
        url: relativeUrl,
        settings,
      },
    });
  } catch (err) {
    next(err);
  }
}
