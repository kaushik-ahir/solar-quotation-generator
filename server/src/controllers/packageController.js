import Product from '../models/Product.js';
import SolarPackage from '../models/SolarPackage.js';
import AppError from '../utils/AppError.js';
import { calculateSolarCapacityKwp } from '../utils/capacity.js';

async function resolvePackageCapacity(defaultPanelId, panelQuantity) {
  const panel = await Product.findById(defaultPanelId);
  if (!panel) {
    throw new AppError('Selected default solar panel was not found.', 400);
  }
  const wattage = panel.capacityUnit === 'kWp' || panel.capacityUnit === 'kW'
    ? panel.capacity * 1000
    : panel.capacity;
  return calculateSolarCapacityKwp(wattage, panelQuantity);
}

export async function listPackages(req, res, next) {
  try {
    const { status = 'all', systemType = 'all', search = '' } = req.query;
    const filter = {};
    if (status === 'active') filter.isActive = true;
    else if (status === 'inactive') filter.isActive = false;
    if (systemType && systemType !== 'all') filter.systemType = systemType;
    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const packages = await SolarPackage.find(filter)
      .populate('defaultPanelId')
      .populate('defaultInverterId')
      .populate('items.productId')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: packages });
  } catch (err) {
    next(err);
  }
}

export async function getPackageById(req, res, next) {
  try {
    const pkg = await SolarPackage.findById(req.params.id)
      .populate('defaultPanelId')
      .populate('defaultInverterId')
      .populate('items.productId');
    if (!pkg) {
      throw new AppError('Solar package not found.', 404);
    }
    res.json({ success: true, data: pkg });
  } catch (err) {
    next(err);
  }
}

export async function createPackage(req, res, next) {
  try {
    const calculatedCapacityKwp = await resolvePackageCapacity(
      req.body.defaultPanelId,
      req.body.panelQuantity
    );

    const created = await SolarPackage.create({
      ...req.body,
      calculatedCapacityKwp,
    });

    const populated = await SolarPackage.findById(created._id)
      .populate('defaultPanelId')
      .populate('defaultInverterId')
      .populate('items.productId');

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
}

export async function updatePackage(req, res, next) {
  try {
    const existing = await SolarPackage.findById(req.params.id);
    if (!existing) {
      throw new AppError('Solar package not found.', 404);
    }

    const calculatedCapacityKwp = await resolvePackageCapacity(
      req.body.defaultPanelId,
      req.body.panelQuantity
    );

    Object.assign(existing, {
      ...req.body,
      calculatedCapacityKwp,
    });
    await existing.save();

    const populated = await SolarPackage.findById(existing._id)
      .populate('defaultPanelId')
      .populate('defaultInverterId')
      .populate('items.productId');

    res.json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
}

export async function togglePackageStatus(req, res, next) {
  try {
    const pkg = await SolarPackage.findById(req.params.id);
    if (!pkg) {
      throw new AppError('Solar package not found.', 404);
    }
    pkg.isActive = typeof req.body?.isActive === 'boolean' ? req.body.isActive : !pkg.isActive;
    await pkg.save();
    res.json({ success: true, data: pkg });
  } catch (err) {
    next(err);
  }
}

export async function duplicatePackage(req, res, next) {
  try {
    const source = await SolarPackage.findById(req.params.id);
    if (!source) {
      throw new AppError('Solar package not found.', 404);
    }

    const copy = await SolarPackage.create({
      name: `${source.name} (Copy)`,
      systemType: source.systemType,
      defaultPanelId: source.defaultPanelId,
      panelQuantity: source.panelQuantity,
      calculatedCapacityKwp: source.calculatedCapacityKwp,
      defaultInverterId: source.defaultInverterId,
      items: source.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        pricingClassification: item.pricingClassification,
      })),
      packagePrice: source.packagePrice,
      defaultWarranty: source.defaultWarranty,
      description: source.description,
      isActive: true,
    });

    const populated = await SolarPackage.findById(copy._id)
      .populate('defaultPanelId')
      .populate('defaultInverterId')
      .populate('items.productId');

    res.status(201).json({ success: true, data: populated });
  } catch (err) {
    next(err);
  }
}
