import 'server-only';
import { randomUUID } from 'node:crypto';
import { MongoClient } from 'mongodb';
import { attachDatabasePool } from '@vercel/functions';
import { emailReady } from './email';

// Pages read this at build time, so redeploy after connecting the services.
export const newsletterReady = () => Boolean(process.env.MONGODB_URI) && emailReady();

// Previews and local development share the cluster but never the live data.
const DB_NAME = process.env.VERCEL_ENV === 'production' ? 'bookerscafe' : 'bookerscafe_dev';

let client;
let ready;
// One document per address: _id is the email in lower case, which keeps it unique.
// token is the secret in confirm and unsubscribe links.
async function subscribers() {
  if (!client) {
    client = new MongoClient(process.env.MONGODB_URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    attachDatabasePool(client);
  }
  const col = client.db(DB_NAME).collection('subscribers');
  ready ??= col.createIndex({ token: 1 }, { unique: true });
  try { await ready; } catch (err) { ready = undefined; throw err; } // try again on the next request
  return col;
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const isToken = (t) => typeof t === 'string' && UUID.test(t);

// Saves a signup as pending. Returns the token to email, or null when no email
// should go out: already confirmed, or one was sent in the last five minutes.
export async function addPending({ name, email, interests, page }) {
  const now = new Date();
  const col = await subscribers();
  try {
    const doc = await col.findOneAndUpdate(
      { _id: email, status: { $ne: 'confirmed' }, $or: [{ confirmSentAt: null }, { confirmSentAt: { $lt: new Date(now - 5 * 60 * 1000) } }] },
      {
        $set: { name, interests, sourcePage: page, status: 'pending', consentAt: now, confirmSentAt: now, unsubscribedAt: null },
        $setOnInsert: { token: randomUUID(), createdAt: now, confirmedAt: null },
      },
      { upsert: true, returnDocument: 'after' },
    );
    return doc.token;
  } catch (err) {
    if (err.code === 11000) return null; // the address exists but did not match the filter
    throw err;
  }
}

// Lets the visitor try again straight away when the email could not be sent.
export async function clearConfirmSent(token) {
  await (await subscribers()).updateOne({ token }, { $set: { confirmSentAt: null } });
}

export async function confirm(token) {
  const res = await (await subscribers()).updateOne(
    { token, status: { $in: ['pending', 'confirmed'] } },
    [{ $set: { status: 'confirmed', confirmedAt: { $ifNull: ['$confirmedAt', '$$NOW'] } } }],
  );
  return res.matchedCount > 0;
}

export async function unsubscribe(token) {
  const res = await (await subscribers()).updateOne(
    { token },
    [{ $set: { status: 'unsubscribed', unsubscribedAt: { $ifNull: ['$unsubscribedAt', '$$NOW'] }, confirmedAt: null, confirmSentAt: null } }],
  );
  return res.matchedCount > 0;
}
