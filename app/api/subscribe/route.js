import { isEmail } from '@/lib/anvay';
import { interests as INTERESTS } from '@/lib/data';
import { sendEmail, siteUrl } from '@/lib/email';
import { BOT_ERROR, isBot } from '@/lib/bots';
import { addPending, clearConfirmSent, newsletterReady } from '@/lib/subscribers';

const fail = (error, status) => Response.json({ error }, { status });

// Newsletter signup: saved as pending until the visitor confirms by email.
// The reply is the same for new and existing addresses, so it does not reveal who subscribes.
export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return fail('Invalid request.', 400);
  if (body.website) return Response.json({ ok: true }); // honeypot: quietly drop bots
  const name = String(body.name || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().toLowerCase();
  if (!name) return fail('Please enter your name.', 400);
  if (!isEmail(email)) return fail('Please enter a valid email address.', 400);
  if (body.consent !== true) return fail('Please tick the consent box.', 400);
  if (!newsletterReady()) return fail('Newsletter sign-ups aren’t open yet. Please check back soon.', 503);

  if (await isBot()) return fail(BOT_ERROR, 403);

  const interests = INTERESTS.filter((i) => Array.isArray(body.interests) && body.interests.includes(i)).slice(0, 3);
  const page = typeof body.page === 'string' && body.page.startsWith('/') ? body.page.slice(0, 200) : null;
  const retry = 'Sorry, we couldn’t sign you up just now. Please try again later.';
  try {
    const token = await addPending({ name, email, interests, page });
    if (token) {
      const sent = await sendEmail({
        to: email,
        subject: 'Confirm your Bookerscafe newsletter',
        text: `Please confirm that you want five book picks from Bookerscafe every Friday:\n\n${siteUrl()}/newsletter/confirm?t=${token}\n\nIf you didn’t ask for this, ignore this email and you won’t be subscribed.`,
      });
      if (!sent) {
        await clearConfirmSent(token);
        return fail(retry, 503);
      }
    }
  } catch (err) {
    console.error('Subscribe failed:', err.code || err.name);
    return fail(retry, 503);
  }
  return Response.json({ ok: true });
}
