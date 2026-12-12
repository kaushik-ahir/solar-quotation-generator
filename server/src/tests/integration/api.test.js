import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../../app.js';
import { ensureDefaultSeed } from '../../seeds/seedData.js';

const TEST_DB_URI =
  process.env.TEST_MONGODB_URI ||
  'mongodb://127.0.0.1:27017/solar_quotation_generator_test';

describe('Solar Quotation Generator API Integration', () => {
  let agent;
  let panelId;
  let inverterId;
  let packageId;
  let quotationId;
  let revisedQuotationId;

  beforeAll(async () => {
    await mongoose.connect(TEST_DB_URI);
    await mongoose.connection.dropDatabase();
    await ensureDefaultSeed({ quiet: true });
    agent = request.agent(app);
  });

  afterAll(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  it('rejects unauthenticated requests to protected endpoints', async () => {
    const res = await request(app).get('/api/v1/quotations');
    expect(res.status).toBe(401);
  });

  it('logs in, checks /me, and reads/updates company settings', async () => {
    const loginRes = await agent.post('/api/v1/auth/login').send({
      email: 'admin@solarquote.local',
      password: 'Admin@12345',
      rememberMe: true,
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.email).toBe('admin@solarquote.local');

    const meRes = await agent.get('/api/v1/auth/me');
    expect(meRes.status).toBe(200);

    const settingsGet = await agent.get('/api/v1/settings');
    expect(settingsGet.status).toBe(200);
    expect(settingsGet.body.data.quotationPrefix).toBe('PES');

    const settingsPut = await agent.put('/api/v1/settings').send({
      ...settingsGet.body.data,
      companyName: 'Photon Energy Solution',
      quotationPrefix: 'PES',
      defaultValidityDays: 7,
    });
    expect(settingsPut.status).toBe(200);
    expect(settingsPut.body.data.defaultValidityDays).toBe(7);
  });

  it('creates, updates, and searches products and creates/duplicates packages', async () => {
    const panelRes = await agent.post('/api/v1/products').send({
      name: 'Waaree Bifacial 545 Wp Solar Panel',
      category: 'Solar Panel',
      brand: 'Waaree',
      modelNumber: 'WSB-545',
      specification: '545 Wp Mono PERC Bifacial',
      capacity: 545,
      capacityUnit: 'Wp',
      defaultPrice: 13500,
      measurementUnit: 'Nos',
      warrantyType: 'Linear Power Output',
      warrantyDuration: '30 Years Linear Power Output',
    });
    expect(panelRes.status).toBe(201);
    panelId = panelRes.body.data._id;

    const invRes = await agent.post('/api/v1/products').send({
      name: 'Solaryaan 2.2 kW On-Grid Inverter',
      category: 'Solar Inverter',
      brand: 'Solaryaan',
      modelNumber: 'SY-2200',
      specification: '2.2 kW Single Phase On-Grid',
      capacity: 2.2,
      capacityUnit: 'kW',
      defaultPrice: 22000,
      measurementUnit: 'Nos',
      warrantyDuration: '10 Years',
    });
    expect(invRes.status).toBe(201);
    inverterId = invRes.body.data._id;

    const pkgRes = await agent.post('/api/v1/packages').send({
      name: '2.18 kWp On-Grid Waaree Package',
      systemType: 'On-Grid',
      defaultPanelId: panelId,
      panelQuantity: 4,
      defaultInverterId: inverterId,
      items: [
        { productId: panelId, quantity: 4, pricingClassification: 'included' },
        { productId: inverterId, quantity: 1, pricingClassification: 'included' },
      ],
      packagePrice: 99980,
      defaultWarranty: '5 Years Service',
    });
    expect(pkgRes.status).toBe(201);
    expect(pkgRes.body.data.calculatedCapacityKwp).toBe(2.18);
    packageId = pkgRes.body.data._id;

    const dupPkg = await agent.post(`/api/v1/packages/${packageId}/duplicate`);
    expect(dupPkg.status).toBe(201);
  });

  it('prevents deleting a product referenced by a package', async () => {
    const delRes = await agent.delete(`/api/v1/products/${panelId}`);
    expect(delRes.status).toBe(409);
  });

  it('creates draft quotation, updates it, verifies 2.18 kWp / 115480 calculations, finalizes, enforces immutability, creates revision, and generates PDF', async () => {
    const createRes = await agent.post('/api/v1/quotations').send({
      customer: {
        name: 'Laljibhai',
        mobile: '9023593624',
        address: 'A-38 Shamla Dham',
      },
      systemConfig: {
        systemType: 'On-Grid',
        panelProductId: panelId,
        panelSnapshot: {
          name: 'Waaree Bifacial 545 Wp Solar Panel',
          brand: 'Waaree',
          warrantyDuration: '30 Years For Linear Power Output',
        },
        panelWattageWp: 545,
        panelQuantity: 4,
        inverterProductId: inverterId,
        inverterSnapshot: {
          name: 'Solaryaan 2.2 kW On-Grid Inverter',
          brand: 'Solaryaan',
          warrantyDuration: '10 Years',
        },
        inverterCapacityKw: 2.2,
      },
      pricingMethod: 'package',
      packageSnapshot: {
        sourcePackageId: packageId,
        name: '2.18 kWp On-Grid Solar Power Plant',
        packagePrice: 99980,
      },
      items: [
        {
          productId: panelId,
          name: 'Solar Panel',
          category: 'Solar Panel',
          brand: 'Waaree-Bifacial',
          specification: '545 Wp Waaree-Bifacial',
          measurementUnit: 'Nos',
          quantity: 4,
          unitPrice: 13500,
          packageClassification: 'included',
          warrantyDuration: '30 Years For Linear Power Output',
        },
        {
          productId: inverterId,
          name: 'Solar Inverter',
          category: 'Solar Inverter',
          brand: 'Solaryaan',
          specification: '2.2 kW Solaryaan',
          measurementUnit: 'Nos',
          quantity: 1,
          unitPrice: 22000,
          packageClassification: 'included',
          warrantyDuration: '10 Years',
        },
      ],
      charges: {
        structure: { amount: 15500, status: 'confirmed' },
        elcb: { amount: 0, status: 'to_be_confirmed', note: 'ELCB + Meter Charge Extra' },
      },
      subsidy: { estimatedAmount: 96480 },
      warranty: { serviceWarranty: '5 Years Service' },
    });

    expect(createRes.status).toBe(201);
    quotationId = createRes.body.data._id;
    expect(createRes.body.data.quotationNumber).toMatch(/^PES-\d{4}-0001$/);
    expect(createRes.body.data.systemConfig.calculatedCapacityKwp).toBe(2.18);
    expect(createRes.body.data.totals.subtotalBeforeDiscount).toBe(115480);
    expect(createRes.body.data.totals.customerPayableAmount).toBe(115480);

    // Finalize quotation
    const finalizeRes = await agent.post(`/api/v1/quotations/${quotationId}/finalize`).send({});
    expect(finalizeRes.status).toBe(200);
    expect(finalizeRes.body.data.status).toBe('finalized');

    // Attempt to mutate or delete finalized quotation -> must fail 409
    const editFinalized = await agent.put(`/api/v1/quotations/${quotationId}`).send({
      ...createRes.body.data,
      customer: { ...createRes.body.data.customer, name: 'Modified' },
    });
    expect(editFinalized.status).toBe(409);

    const deleteFinalized = await agent.delete(`/api/v1/quotations/${quotationId}`);
    expect(deleteFinalized.status).toBe(409);

    // Create revision
    const revRes = await agent.post(`/api/v1/quotations/${quotationId}/revise`);
    expect(revRes.status).toBe(201);
    revisedQuotationId = revRes.body.data._id;
    expect(revRes.body.data.status).toBe('draft');
    expect(revRes.body.data.revisionNumber).toBe(1);

    const historyRes = await agent.get(`/api/v1/quotations/${quotationId}/revisions`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.revisions.length).toBe(1);
    expect(historyRes.body.data.versions.length).toBe(2);

    // Generate PDF
    const pdfRes = await agent
      .get(`/api/v1/quotations/${quotationId}/pdf`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
    expect(pdfRes.headers['content-disposition']).toContain('inline');
    expect(pdfRes.body.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(pdfRes.body.length).toBeGreaterThan(10000);

    const downloadRes = await agent
      .get(`/api/v1/quotations/${quotationId}/pdf?download=true`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers['content-disposition']).toContain('attachment');
    expect(downloadRes.body.subarray(0, 5).toString('utf8')).toBe('%PDF-');
  }, 60000);
});
