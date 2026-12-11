import Product from '../models/Product.js';
import Quotation from '../models/Quotation.js';
import SolarPackage from '../models/SolarPackage.js';
import AppError from '../utils/AppError.js';

export async function listProducts(req, res, next) {
  try {
    const { search = '', category = '', status = 'all' } = req.query;
    const filter = {};

    if (category && category !== 'all') {
      filter.category = category;
    }
    if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [
        { name: regex },
        { brand: regex },
        { modelNumber: regex },
        { specification: regex },
      ];
    }

    const products = await Product.find(filter).sort({ category: 1, name: 1 });
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
}

export async function getProductById(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req, res, next) {
  try {
    const product = await Product.create(req.body);
    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!product) {
      throw new AppError('Product not found.', 404);
    }
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function toggleProductStatus(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }
    const nextStatus =
      typeof req.body?.isActive === 'boolean' ? req.body.isActive : !product.isActive;
    product.isActive = nextStatus;
    await product.save();
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }

    const [referencedInQuotation, referencedInPackage] = await Promise.all([
      Quotation.exists({
        $or: [
          { 'items.productId': product._id },
          { 'systemConfig.panelProductId': product._id },
          { 'systemConfig.inverterProductId': product._id },
        ],
      }),
      SolarPackage.exists({
        $or: [
          { defaultPanelId: product._id },
          { defaultInverterId: product._id },
          { 'items.productId': product._id },
        ],
      }),
    ]);

    if (referencedInQuotation || referencedInPackage) {
      throw new AppError(
        'This product is referenced by existing quotations or packages and cannot be permanently deleted. Deactivate it instead.',
        409
      );
    }

    await product.deleteOne();
    res.json({ success: true, message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function uploadProductMedia(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('Please choose an image file to upload.', 400);
    }
    const field = req.params.type === 'brandLogo' ? 'brandLogoUrl' : 'productImageUrl';
    const relativeUrl = `/uploads/products/${req.file.filename}`;

    const product = await Product.findById(req.params.id);
    if (!product) {
      throw new AppError('Product not found.', 404);
    }

    product[field] = relativeUrl;
    await product.save();

    res.json({ success: true, data: { field, url: relativeUrl, product } });
  } catch (err) {
    next(err);
  }
}
