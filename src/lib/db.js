import mongoose from 'mongoose';

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

/** Without a database the site still opens, with the example menu (see lib/demo.js). */
export const connected = () => Boolean(process.env.MONGODB_URI);

/** Signing in also needs a secret, under one of the two names that the "restaurant" project accepts. */
const secret = () => process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
export const canSignIn = () => connected() && Boolean(secret());

/** Names of the settings that are still to be filled in. */
export const missingSettings = () => Object.entries({
  MONGODB_URI: process.env.MONGODB_URI,
  AUTH_SECRET: secret(),
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
}).filter(([, value]) => !value).map(([name]) => name);

async function dbConnect() {
  const MONGODB_URI = process.env.MONGODB_URI;
  if (!MONGODB_URI) {
    throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, { bufferCommands: false, serverSelectionTimeoutMS: 8000 }).then((m) => m);
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    throw e;
  }

  return cached.conn;
}

export default dbConnect;
