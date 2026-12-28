import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer = null;

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI;

  if (uri && process.env.USE_IN_MEMORY_DB !== 'true') {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
      console.log(`MongoDB connected: ${uri}`);
      return;
    } catch (err) {
      console.warn(`Local/Atlas MongoDB unavailable (${err.message}). Starting in-memory MongoDB...`);
    }
  }

  memoryServer = await MongoMemoryServer.create();
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  console.log('MongoDB (in-memory Mongoose instance) connected');
}
