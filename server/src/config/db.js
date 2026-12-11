import mongoose from 'mongoose';
import env from './env.js';

/**
 * Connect to MongoDB using the configured URI.
 */
export async function connectDB(uri = env.mongodbUri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  return mongoose.connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
