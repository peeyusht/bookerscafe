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

export async function sendEmail({ to, subject, text, replyTo }) {
  if (!emailReady()) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, ...(replyTo && { reply_to: replyTo }) }),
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
