import { createHash } from 'node:crypto';
import { createAnvayLead, isEmail, splitName } from '@/lib/anvay';

const TYPES = { publisher: 'Publishing', school: 'School', brand: 'Brand', contact: 'Books – reader' };
const BUSINESS = ['publisher', 'school', 'brand'];

// Business enquiries become Anvay leads straight away (they are not newsletter signups).
export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (!b) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  if (b.website_hp) return Response.json({ ok: true });
  const type = TYPES[b.type] ? b.type : 'contact';
  const name = String(b.name || '').trim().slice(0, 120);
  const message = String(b.message || '').trim().slice(0, 4000);
  if (!name || !message) return Response.json({ error: 'Please fill in your name and message.' }, { status: 400 });
  if (!isEmail(b.email)) return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  if (b.consent !== true) return Response.json({ error: 'Please tick the consent box.' }, { status: 400 });

  let anvay = { sent: false, reason: 'not_business' };
  if (BUSINESS.includes(type)) {
    anvay = await createAnvayLead({
      company_name: String(b.company || '').trim().slice(0, 160) || 'Bookerscafe enquiry',
      ...splitName(name),
      email: b.email.trim(),
      phone: String(b.phone || '').trim().slice(0, 30) || undefined,
      position: String(b.position || '').trim().slice(0, 120) || undefined,
      industry: TYPES[type],
      requirements: `Bookerscafe ${type} enquiry: ${message}`,
    }, 'enquiry-' + createHash('sha256').update(`${b.email.trim().toLowerCase()}|${message}`).digest('hex').slice(0, 32)).catch(() => ({ sent: false, reason: 'error' }));
  }
  return Response.json({ ok: true, anvay: anvay.sent });
}
