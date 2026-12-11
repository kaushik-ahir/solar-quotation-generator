import app from './app.js';
import env from './config/env.js';
import { connectDB } from './config/db.js';
import { ensureDefaultSeed } from './seeds/seedData.js';

async function startServer() {
  try {
    await connectDB();
    await ensureDefaultSeed({ quiet: true });
    app.listen(env.port, () => {
      console.info(`Solar Quotation API listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
