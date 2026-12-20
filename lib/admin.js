import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { db, dbReady } from './db';
import { emailReady, sendEmail, siteUrl } from './email';

// One administrator, NEWSLETTER_EDITOR, who signs in with a link sent by email.
// Only hashes of links and sessions are stored, so the database alone cannot sign anyone in.
const COOKIE = 'bc_admin';
const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const SESSION = 7 * DAY;

export const adminReady = () => Boolean(process.env.NEWSLETTER_EDITOR) && dbReady() && emailReady();
const hash = (t) => createHash('sha256').update(String(t)).digest('hex');

let indexed;
async function auth() {
  const col = db().collection('admin_auth');
  indexed ??= col.createIndex({ purgeAt: 1 }, { expireAfterSeconds: 0 });
  try { await indexed; } catch (err) { indexed = undefined; throw err; }
  return col;
}

async function issueToken(kind, lifetime) {
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  await (await auth()).insertOne({ _id: hash(token), kind, createdAt: new Date(now), expiresAt: new Date(now + lifetime), purgeAt: new Date(now + Math.max(lifetime, DAY)) });
  return token;
}

// Emails a sign-in link. Any other address gets nothing, and links are limited so the
// form cannot be used to flood the inbox or use up the day's emails.
export async function sendLoginLink(email) {
  const admin = process.env.NEWSLETTER_EDITOR.trim();
  if (email.toLowerCase() !== admin.toLowerCase()) return;
  const col = await auth();
  const recent = (ms) => col.countDocuments({ kind: 'login', createdAt: { $gt: new Date(Date.now() - ms) } });
  if ((await recent(MIN)) >= 1 || (await recent(DAY)) >= 20) return;
  const token = await issueToken('login', 15 * MIN);
  await sendEmail({
    to: admin,
    subject: 'Sign in to Bookerscafe admin',
    text: `Open this link to sign in. It works once, for 15 minutes:\n\n${siteUrl()}/admin/login?t=${token}\n\nIf you didn’t ask for this, ignore this email.`,
  });
}

// Uses up a sign-in link and starts a session.
export async function signInWith(token) {
  const used = await (await auth()).findOneAndUpdate(
    { _id: hash(token), kind: 'login', used: { $ne: true }, expiresAt: { $gt: new Date() } },
    { $set: { used: true } },
  );
  if (!used) return false;
  (await cookies()).set(COOKIE, await issueToken('session', SESSION), {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/admin', maxAge: SESSION / 1000,
  });
  return true;
}

export async function isAdmin() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !adminReady()) return false;
  return Boolean(await (await auth()).findOne({ _id: hash(token), kind: 'session', expiresAt: { $gt: new Date() } }));
}

// Every admin page and every admin action must call this first.
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin/login');
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token && adminReady()) await (await auth()).deleteOne({ _id: hash(token), kind: 'session' });
  jar.delete({ name: COOKIE, path: '/admin' });
}
