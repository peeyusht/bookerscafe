import { isEmail } from '@/lib/anvay';

// Newsletter signup. Planned flow: save as "pending" in Supabase, send a
// confirmation email, and create the Anvay lead only after confirmation
// (see lib/anvay.js). The database and email sender are not connected yet,
// so valid signups are refused rather than silently dropped. The pages show
// NewsletterSoon instead of NewsletterForm until this works.
export async function POST(req) {
  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ error: 'Invalid request.' }, { status: 400 });
  if (body.website) return Response.json({ ok: true }); // honeypot: quietly drop bots
  const name = String(body.name || '').trim().slice(0, 120);
  if (!name) return Response.json({ error: 'Please enter your name.' }, { status: 400 });
  if (!isEmail(body.email)) return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  if (body.consent !== true) return Response.json({ error: 'Please tick the consent box.' }, { status: 400 });
  return Response.json({ error: 'Newsletter sign-ups aren’t open yet. Please check back soon.' }, { status: 503 });
}
