import 'server-only';
import { MongoClient } from 'mongodb';
import { attachDatabasePool } from '@vercel/functions';

export const dbReady = () => Boolean(process.env.MONGODB_URI);
// Previews and local development share the cluster but never the live data.
export const DB_NAME = process.env.VERCEL_ENV === 'production' ? 'bookerscafe' : 'bookerscafe_dev';

let client;
export function db() {
  if (!client) {
    client = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    attachDatabasePool(client);
  }
  return client.db(DB_NAME);
}
