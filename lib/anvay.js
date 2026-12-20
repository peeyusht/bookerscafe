// Server-only helper that sends a lead to Anvay's website intake
// (POST /api/public/contact-form, documented in Anvay's docs/public-api.md).
// Anvay works out the website from the secret, and accepts only these fields:
//   name, email, message (required); company, phone, subject (optional).
// Every call creates a new lead: Anvay does not de-duplicate website leads.
import 'server-only';

const DEFAULT_INTAKE_URL = 'https://anvay.pavaktech.com/api/public/contact-form';
const LIMITS = { name: 200, email: 254, company: 200, phone: 40, subject: 200, message: 5000 };

export async function sendToAnvay(lead) {
  const secret = process.env.WEBSITE_INTAKE_SECRET;
  if (!secret) return { sent: false, reason: 'not_configured' };

  const body = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    const value = String(lead[field] ?? '').trim().slice(0, max);
    if (value) body[field] = value;
  }

  try {
    const res = await fetch(process.env.ANVAY_INTAKE_URL || DEFAULT_INTAKE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secret}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      // Status only: the body is personal data and must not be logged.
      console.error('Anvay intake failed:', res.status);
      return { sent: false, reason: `http_${res.status}` };
    }
    const data = await res.json().catch(() => ({}));
    return { sent: true, reference: data.reference ?? null };
  } catch (err) {
    console.error('Anvay intake error:', err.name);
    return { sent: false, reason: 'network' };
  }
}

export const isEmail = (s) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length < 200;
