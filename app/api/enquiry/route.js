import { sendToAnvay, isEmail } from '@/lib/anvay';
import { inboxReady, sendEmail } from '@/lib/email';
import { BOT_ERROR, isBot } from '@/lib/bots';

const LABELS = { publisher: 'Publisher or author', school: 'School', brand: 'Brand or sponsor', contact: 'General question' };
const BUSINESS = ['publisher', 'school', 'brand'];

// Business enquiries (publisher, school, brand) become Anvay leads straight away.
// General questions are not sales leads, so they are emailed to CONTACT_EMAIL.
// Business enquiries Anvay does not accept are emailed there too. Never report
// success unless Anvay or the inbox accepted the enquiry.
function notDelivered(text) {
  const email = process.env.CONTACT_EMAIL;
  return Response.json({ error: email ? `${text} You can also email us at ${email}.` : text }, { status: 503 });
}

export async function POST(req) {
  const b = await req.json().catch(() => null);
  if (!b) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  if (b.website_hp) return Response.json({ ok: true }); // honeypot: quietly drop bots
  const type = LABELS[b.type] ? b.type : 'contact';
  const name = String(b.name || '').trim().slice(0, 120);
  const message = String(b.message || '').trim().slice(0, 4000);
  if (!name || !message) return Response.json({ error: 'Please fill in your name and message.' }, { status: 400 });
  if (!isEmail(b.email)) return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  if (b.consent !== true) return Response.json({ error: 'Please tick the consent box.' }, { status: 400 });

  const business = BUSINESS.includes(type);
  if (!business && !inboxReady()) return notDelivered('We can’t take general questions through this form yet.');

  if (await isBot()) return Response.json({ error: BOT_ERROR }, { status: 403 });

  const position = String(b.position || '').trim();
  const enquiry = {
    name,
    email: b.email.trim(),
    company: b.company,
    phone: b.phone,
    subject: `Bookerscafe: ${LABELS[type]} enquiry`,
    message: position ? `${message}\n\nJob title: ${position}` : message,
  };
  let delivered = business && (await sendToAnvay(enquiry)).sent;
  if (!delivered && inboxReady()) {
    delivered = await sendEmail({
      to: process.env.CONTACT_EMAIL,
      replyTo: enquiry.email,
      subject: enquiry.subject,
      text: `${business ? 'Anvay did not accept this enquiry, so please add it there by hand.\n\n' : ''}From: ${name} <${enquiry.email}>\nCompany: ${String(b.company || '-').slice(0, 200)}\nPhone: ${String(b.phone || '-').slice(0, 40)}\n\n${enquiry.message}`,
    });
  }
  if (!delivered) return notDelivered('Sorry, we couldn’t confirm that your enquiry reached us. Please try again later.');
  return Response.json({ ok: true });
}
