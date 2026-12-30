import fs from 'fs';
import path from 'path';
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
      console.warn(`Local/Atlas MongoDB unavailable (${err.message}). Starting persistent local MongoDB...`);
    }
  }

  const dbPath = path.resolve('server/.data/mongodb');
  fs.mkdirSync(dbPath, { recursive: true });

  memoryServer = await MongoMemoryServer.create({
    instance: {
      dbPath,
      storageEngine: 'wiredTiger',
    },
  });
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  console.log(`MongoDB (persistent local storage at ${dbPath}) connected`);
}

export async function closeDatabase() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
