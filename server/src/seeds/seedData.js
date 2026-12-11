import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import CompanySettings from '../models/CompanySettings.js';
import Product from '../models/Product.js';
import SolarPackage from '../models/SolarPackage.js';
import Quotation from '../models/Quotation.js';
import { calculateSolarCapacityKwp } from '../utils/capacity.js';
import { calculateQuotation } from '../services/calculationService.js';
import { generateNextQuotationNumber } from '../services/numberingService.js';

/**
 * Ensure an initial admin user and default settings exist on clean databases.
 */
export async function ensureDefaultSeed({ quiet = false } = {}) {
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@solarquote.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    admin = await User.create({
      name: 'System Administrator',
      email: adminEmail,
      passwordHash,
      role: 'admin',
      isActive: true,
    });
    if (!quiet) {
      console.info(`Created default admin user: ${adminEmail}`);
    }
  }

  let settings = await CompanySettings.findOne({ singletonKey: 'default' });
  if (!settings) {
    settings = await CompanySettings.create({
      singletonKey: 'default',
      companyName: 'Photon Energy Solution',
      address: '103, G9 Business Center, Near Sumukh Circle, Dindoli, Surat - 394210',
      contactNumber: '+91 7046130420',
      email: 'info@photonenergysolution.example',
      bankName: 'State Bank of India',
      accountHolderName: 'PHOTON ENERGY SOLUTION',
      accountNumber: '66017050362',
      ifscCode: 'SBIN0011020',
      branch: 'Aai Mata Road',
      quotationPrefix: 'PES',
      defaultValidityDays: 7,
      defaultServiceWarranty: '5 Years Complete Project Service Warranty',
    });
  }

  return { admin, settings };
}

/**
 * Populate realistic sample products, package, and a sample draft quotation modeled on the reference PDF.
 */
export async function seedSampleCatalogAndQuotation() {
  const { admin, settings } = await ensureDefaultSeed();

  const existingCount = await Product.countDocuments();
  if (existingCount > 0) {
    return { message: 'Sample catalog already populated.' };
  }

  const products = await Product.insertMany([
    {
      name: 'Waaree Bifacial 545 Wp Solar Panel',
      category: 'Solar Panel',
      brand: 'Waaree',
      modelNumber: 'WSB-545',
      specification: '545 Wp Mono PERC Bifacial Module',
      capacity: 545,
      capacityUnit: 'Wp',
      defaultPrice: 13500,
      measurementUnit: 'Nos',
      warrantyType: 'Linear Power Output',
      warrantyDuration: '30 Years Linear Power Output',
    },
    {
      name: 'Solaryaan 2.2 kW On-Grid Inverter',
      category: 'Solar Inverter',
      brand: 'Solaryaan',
      modelNumber: 'SY-2200-OG',
      specification: '2.2 kW Single Phase On-Grid String Inverter',
      capacity: 2.2,
      capacityUnit: 'kW',
      defaultPrice: 22000,
      measurementUnit: 'Nos',
      warrantyType: 'Manufacturer Warranty',
      warrantyDuration: '10 Years Manufacturer Warranty',
    },
    {
      name: 'Elevated GI Solar Mounting Structure',
      category: 'Solar Structure',
      brand: 'APL Apollo',
      modelNumber: 'GI-8040-6040',
      specification: '80x40mm Leg + Rafter, 60x40mm Box Pipe Purlin',
      capacity: 0,
      capacityUnit: 'N/A',
      defaultPrice: 15500,
      measurementUnit: 'Set',
      warrantyType: 'Structural Warranty',
      warrantyDuration: '10 Years Anti-Rust',
    },
    {
      name: 'Polycab 2.5 Sq mm Cu DC Cable',
      category: 'DC Cable',
      brand: 'Polycab',
      modelNumber: 'PC-DC-2.5',
      specification: '2.5 Sq mm Tinned Copper UV-Resistant DC Solar Cable',
      capacity: 0,
      capacityUnit: 'N/A',
      defaultPrice: 65,
      measurementUnit: 'Meter',
      warrantyType: 'Manufacturer Warranty',
      warrantyDuration: '5 Years',
    },
    {
      name: 'Polycab 2.5 Sq mm Cu AC Cable',
      category: 'AC Cable',
      brand: 'Polycab',
      modelNumber: 'PC-AC-2.5',
      specification: '2.5 Sq mm Copper Armoured/Flexible AC Cable',
      capacity: 0,
      capacityUnit: 'N/A',
      defaultPrice: 75,
      measurementUnit: 'Meter',
      warrantyType: 'Manufacturer Warranty',
      warrantyDuration: '5 Years',
    },
    {
      name: 'ACDB / DCDB Protection Combo Box',
      category: 'ACDB',
      brand: 'Havells / L&T',
      modelNumber: 'ACDC-1P-SPD',
      specification: '1-Phase ACDB + DCDB Combo with SPD, MCB & Fuse',
      capacity: 0,
      capacityUnit: 'N/A',
      defaultPrice: 4500,
      measurementUnit: 'Combo',
      warrantyType: 'Manufacturer Warranty',
      warrantyDuration: '2 Years',
    },
    {
      name: 'Copper Bonded Earthing Kit (1.5 mtr)',
      category: 'Earthing Kit',
      brand: 'Standard',
      modelNumber: 'EK-48-1500',
      specification: '48 mm Dia. Copper Coated 1.5 Meter Rod + BFC Bag',
      capacity: 0,
      capacityUnit: 'N/A',
      defaultPrice: 1800,
      measurementUnit: 'Kit',
      warrantyType: 'Standard',
      warrantyDuration: '5 Years',
    },
    {
      name: 'Copper Lightning Arrestor',
      category: 'Lightning Arrestor',
      brand: 'Standard',
      modelNumber: 'LA-CU-1',
      specification: 'Conventional Copper Spike Lightning Arrestor',
      capacity: 0,
      capacityUnit: 'N/A',
      defaultPrice: 2200,
      measurementUnit: 'Nos',
      warrantyType: 'Standard',
      warrantyDuration: '5 Years',
    },
    {
      name: 'IP65 MC4 Solar Connector Pair',
      category: 'MC4 Connector',
      brand: 'Standard',
      modelNumber: 'MC4-IP65',
      specification: 'IP65 Rated 1000V DC Male/Female Connector',
      capacity: 0,
      capacityUnit: 'N/A',
      defaultPrice: 120,
      measurementUnit: 'Pair',
      warrantyType: 'Standard',
      warrantyDuration: '2 Years',
    },
    {
      name: 'SS 304 Cable Ties & J-Bolt Fasteners',
      category: 'Cable Accessories',
      brand: 'Standard',
      modelNumber: 'SS304-FAST',
      specification: '300 x 4.8 mm SS 304 Cable Ties & M8 J-Bolts',
      capacity: 0,
      capacityUnit: 'N/A',
      defaultPrice: 1200,
      measurementUnit: 'Lot',
      warrantyType: 'Standard',
      warrantyDuration: 'N/A',
    },
    {
      name: 'Polycab 25mm PVC Conduit Material',
      category: 'Other Materials',
      brand: 'Polycab',
      modelNumber: 'PC-PVC-25',
      specification: '25 mm Heavy Duty FR PVC Conduit & Fittings',
      capacity: 0,
      capacityUnit: 'N/A',
      defaultPrice: 1500,
      measurementUnit: 'Lot',
      warrantyType: 'Standard',
      warrantyDuration: 'N/A',
    },
  ]);

  const byName = Object.fromEntries(products.map((p) => [p.name, p]));
  const panel = byName['Waaree Bifacial 545 Wp Solar Panel'];
  const inverter = byName['Solaryaan 2.2 kW On-Grid Inverter'];

  const solarPkg = await SolarPackage.create({
    name: '2.18 kWp On-Grid Waaree Bifacial Package',
    systemType: 'On-Grid',
    defaultPanelId: panel._id,
    panelQuantity: 4,
    calculatedCapacityKwp: calculateSolarCapacityKwp(545, 4),
    defaultInverterId: inverter._id,
    items: [
      { productId: panel._id, quantity: 4, pricingClassification: 'included' },
      { productId: inverter._id, quantity: 1, pricingClassification: 'included' },
      { productId: byName['Polycab 2.5 Sq mm Cu DC Cable']._id, quantity: 25, pricingClassification: 'included' },
      { productId: byName['Polycab 2.5 Sq mm Cu AC Cable']._id, quantity: 20, pricingClassification: 'included' },
      { productId: byName['ACDB / DCDB Protection Combo Box']._id, quantity: 1, pricingClassification: 'included' },
      { productId: byName['Copper Bonded Earthing Kit (1.5 mtr)']._id, quantity: 3, pricingClassification: 'included' },
      { productId: byName['Copper Lightning Arrestor']._id, quantity: 1, pricingClassification: 'included' },
      { productId: byName['IP65 MC4 Solar Connector Pair']._id, quantity: 4, pricingClassification: 'included' },
      { productId: byName['SS 304 Cable Ties & J-Bolt Fasteners']._id, quantity: 1, pricingClassification: 'included' },
      { productId: byName['Polycab 25mm PVC Conduit Material']._id, quantity: 1, pricingClassification: 'included' },
    ],
    packagePrice: 99980,
    defaultWarranty: '5 Years Complete Project Service Warranty',
    description: '2.18 kWp On-Grid rooftop solar plant with Waaree 545 Wp Bifacial panels and Solaryaan 2.2 kW inverter.',
    isActive: true,
  });

  const quotationNumber = await generateNextQuotationNumber({
    prefix: settings.quotationPrefix,
    numberingFormat: settings.numberingFormat,
  });

  const quotePayload = {
    customer: {
      name: 'Laljibhai',
      mobile: '9023593624',
      address: 'A-38 Shamla Dham',
      installationAddress: 'A-38 Shamla Dham',
      notes: 'Sample reference quotation',
    },
    systemConfig: {
      systemType: 'On-Grid',
      panelProductId: panel._id,
      panelSnapshot: {
        name: panel.name,
        brand: panel.brand,
        modelNumber: panel.modelNumber,
        specification: panel.specification,
        warrantyDuration: panel.warrantyDuration,
      },
      panelWattageWp: 545,
      panelQuantity: 4,
      inverterProductId: inverter._id,
      inverterSnapshot: {
        name: inverter.name,
        brand: inverter.brand,
        modelNumber: inverter.modelNumber,
        specification: inverter.specification,
        warrantyDuration: inverter.warrantyDuration,
      },
      inverterCapacityKw: 2.2,
    },
    pricingMethod: 'package',
    showItemWisePrices: false,
    packageSnapshot: {
      sourcePackageId: solarPkg._id,
      name: solarPkg.name,
      packagePrice: 99980,
      description: solarPkg.description,
      isCustomPackage: false,
    },
    items: solarPkg.items.map((entry, idx) => {
      const prod = products.find((p) => p._id.equals(entry.productId));
      return {
        productId: prod._id,
        name: prod.name,
        category: prod.category,
        brand: prod.brand,
        modelNumber: prod.modelNumber,
        specification: prod.specification,
        capacity: prod.capacity,
        capacityUnit: prod.capacityUnit,
        measurementUnit: prod.measurementUnit,
        quantity: entry.quantity,
        unitPrice: prod.defaultPrice,
        packageClassification: entry.pricingClassification,
        warrantyType: prod.warrantyType,
        warrantyDuration: prod.warrantyDuration,
        sortOrder: idx,
      };
    }),
    charges: {
      structure: { amount: 15500, status: 'confirmed', note: 'Elevated GI Structure' },
      installation: { amount: 0, status: 'confirmed', note: 'Included in package' },
      transportation: { amount: 0, status: 'confirmed', note: 'Included in package' },
      elcb: { amount: 0, status: 'to_be_confirmed', note: 'ELCB + Meter Charge Extra' },
      meter: { amount: 0, status: 'to_be_confirmed', note: 'DISCOM Meter Charge Extra' },
      customCharges: [],
    },
    discount: { type: 'fixed', value: 0 },
    tax: { enabled: false, ratePercentage: 0 },
    subsidy: {
      estimatedAmount: 96480,
      note: 'Quoted example subsidy estimate; subject to PM Surya Ghar / DISCOM eligibility.',
    },
    payment: {
      arrangement: 'full',
      agreedPayableAmount: 115480,
      paymentTerms: settings.defaultPaymentTerms,
    },
    warranty: {
      serviceWarranty: '5 Years Service',
      notes: settings.defaultWarrantyNotes,
    },
    termsAndConditions: settings.defaultTermsAndConditions,
  };

  const calculated = calculateQuotation(quotePayload);
  const validUntilDate = new Date();
  validUntilDate.setDate(validUntilDate.getDate() + 7);

  const sampleQuotation = new Quotation({
    ...quotePayload,
    ...calculated,
    quotationNumber,
    status: 'draft',
    quotationDate: new Date(),
    validityDays: 7,
    validUntilDate,
    companySnapshot: {
      companyName: settings.companyName,
      companyLogoUrl: settings.companyLogoUrl,
      address: settings.address,
      contactNumber: settings.contactNumber,
      email: settings.email,
      gstin: settings.gstin,
      bankName: settings.bankName,
      accountHolderName: settings.accountHolderName,
      accountNumber: settings.accountNumber,
      ifscCode: settings.ifscCode,
      branch: settings.branch,
      authorizedSignatureUrl: settings.authorizedSignatureUrl,
      authorizedSignatoryName: settings.authorizedSignatoryName,
      pdfHeaderAppearance: settings.pdfHeaderAppearance,
      showLogo: settings.showLogo,
      showBankDetails: settings.showBankDetails,
      showSignature: settings.showSignature,
    },
    createdBy: admin._id,
    updatedBy: admin._id,
  });
  sampleQuotation.rootQuotationId = sampleQuotation._id;
  await sampleQuotation.save();

  return { message: 'Seeded sample products, package, and draft quotation.' };
}
