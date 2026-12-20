// Server-only email sending through Resend's HTTP API.
import 'server-only';

export const emailReady = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

// General questions, and business enquiries Anvay did not accept, go to this inbox.
export const inboxReady = () => emailReady() && Boolean(process.env.CONTACT_EMAIL);

export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  const host = process.env.VERCEL_ENV === 'production' ? process.env.VERCEL_PROJECT_PRODUCTION_URL : process.env.VERCEL_URL;
  return host ? `https://${host}` : 'http://localhost:3000';
}

export async function sendEmail({ to, subject, text, html, replyTo, idempotencyKey }) {
  if (!emailReady()) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.RESEND_API_KEY}`, ...(idempotencyKey && { 'Idempotency-Key': idempotencyKey }) },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, ...(html && { html }), ...(replyTo && { reply_to: replyTo }) }),
      signal: AbortSignal.timeout(8000),
    });
    // Status only: the message is personal data and must not be logged.
    if (!res.ok) console.error('Email failed:', res.status);
    return res.ok;
  } catch (err) {
    console.error('Email error:', err.name);
    return false;
  }
}

// Sends up to 100 emails in one request; Resend accepts all of them or none.
// Returns 'sent', 'limit', 'refused', or 'unknown' when Resend never answered.
// Retries reuse the key, so a lost reply cannot send the batch twice.
export async function sendBatch(emails, idempotencyKey) {
  const body = JSON.stringify(emails.map(({ to, ...rest }) => ({ from: process.env.EMAIL_FROM, to: [to], ...rest })));
  let result = 'unknown';
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt) await new Promise((r) => setTimeout(r, 1000 * attempt));
    try {
      const res = await fetch('https://api.resend.com/emails/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Idempotency-Key': idempotencyKey },
        body,
        signal: AbortSignal.timeout(20000),
      });
      if (res.ok) return 'sent';
      const { name } = await res.json().catch(() => ({}));
      console.error('Email batch failed:', res.status, name);
      if (/quota/.test(name)) return 'limit';
      if (res.status < 500 && res.status !== 429) return 'refused';
      result = res.status === 429 ? 'refused' : 'unknown';
    } catch (err) {
      console.error('Email batch error:', err.name);
      result = 'unknown';
    }
  }
  return result;
}
