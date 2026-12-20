import { unsubscribe, isToken, newsletterReady } from '@/lib/subscribers';

export async function POST(req) {
  const body = await req.json().catch(() => null);
  const invalid = () => Response.json({ error: 'This link is not valid. Please use the link in your latest email.' }, { status: 400 });
  if (!isToken(body?.token) || !newsletterReady()) return invalid();
  try {
    return (await unsubscribe(body.token)) ? Response.json({ ok: true }) : invalid();
  } catch (err) {
    console.error('unsubscribe failed:', err.code || err.name);
    return Response.json({ error: 'Something went wrong. Please try again later.' }, { status: 503 });
  }
}
