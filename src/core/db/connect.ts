import mongoose from 'mongoose';
import { env } from '@/core/config/env';

let cachedConnection: typeof mongoose | null = null;
let connectionPromise: Promise<typeof mongoose> | null = null;
let listenersAttached = false;

function attachConnectionListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('MongoDB reconnected');
  });

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB runtime error', err);
  });
}

export async function connectDB(): Promise<typeof mongoose> {
  attachConnectionListeners();

  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }

  if (cachedConnection && mongoose.connection.readyState !== 1) {
    cachedConnection = null;
    connectionPromise = null;
  }

  if (!connectionPromise) {
    console.log('Connecting to MongoDB...');
    const start = Date.now();

    connectionPromise = mongoose
      .connect(env.MONGODB_URI, {
        bufferCommands: false,
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 5000,
      })
      .then((conn) => {
        cachedConnection = conn;
        console.log(`Connected to MongoDB (db: ${conn.connection.name}, ${Date.now() - start}ms)`);
        return conn;
      })
      .catch((err) => {
        cachedConnection = null;
        connectionPromise = null;
        console.error('MongoDB connection failed', err);
        throw err;
      });
  }

  return connectionPromise;
}
