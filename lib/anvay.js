// Server-only helper that creates a lead in Anvay through its inbound API.
// Requires ANVAY_API_URL and ANVAY_API_KEY. Without them it does nothing and
// reports { sent: false }, so the preview site never fails a form.
import 'server-only';

export async function createAnvayLead(lead, idempotencyKey) {
  const url = process.env.ANVAY_API_URL;
  const key = process.env.ANVAY_API_KEY;
  if (!url || !key) return { sent: false, reason: 'not_configured' };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({ source: 'website', website: 'bookerscafe.com', ...lead }),
    signal: AbortSignal.timeout(8000),
  });
  // Anvay refuses a second lead with the same email: treat that as already synced.
  if (res.status === 409) return { sent: true, duplicate: true };
  if (!res.ok) return { sent: false, reason: `http_${res.status}` };
  const data = await res.json().catch(() => ({}));
  return { sent: true, leadId: data.id ?? null };
}

export function splitName(full = '') {
  const parts = full.trim().split(/\s+/);
  return { first_name: parts[0] || '', last_name: parts.slice(1).join(' ') };
}

export const isEmail = (s) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) && s.length < 200;
