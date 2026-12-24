import mongoose from 'mongoose';
import { env } from '../config/env.ts';

let devMemoryServer: { stop: () => Promise<boolean> } | null = null;

export async function connectDb(uri = env.MONGODB_URI): Promise<void> {
  if (uri) {
    await mongoose.connect(uri, { dbName: env.MONGODB_DB_NAME });
    return;
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('MONGODB_URI is required in production.');
  }

  // Dynamic module name avoids requiring devDependency types during production builds.
  const pkgName = 'mongodb-memory-server';
  const mod = (await import(pkgName)) as {
    MongoMemoryServer: {
      create: () => Promise<{
        getUri: () => string;
        stop: () => Promise<boolean>;
      }>;
    };
  };
  const server = await mod.MongoMemoryServer.create();
  devMemoryServer = server;
  console.warn(
    'MONGODB_URI not set; running with temporary in-memory MongoDB for development.',
  );
  await mongoose.connect(server.getUri());
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  if (devMemoryServer) {
    await devMemoryServer.stop();
    devMemoryServer = null;
  }
}
