import { connectDB, disconnectDB } from '../config/db.js';
import { seedSampleCatalogAndQuotation } from './seedData.js';

async function runSeed() {
  try {
    await connectDB();
    const res = await seedSampleCatalogAndQuotation();
    console.info(res.message);
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

runSeed();
