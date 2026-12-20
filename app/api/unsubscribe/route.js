import { unsubscribe, isToken, newsletterReady } from '@/lib/subscribers';

// Called by the unsubscribe page, and by mail apps' own one-click button (token in the address).
export async function POST(req) {
  const token = new URL(req.url).searchParams.get('t') ?? (await req.json().catch(() => null))?.token;
  const invalid = () => Response.json({ error: 'This link is not valid. Please use the link in your latest email.' }, { status: 400 });
  if (!isToken(token) || !newsletterReady()) return invalid();
  try {
    return (await unsubscribe(token)) ? Response.json({ ok: true }) : invalid();
  } catch (err) {
    console.error('unsubscribe failed:', err.code || err.name);
    return Response.json({ error: 'Something went wrong. Please try again later.' }, { status: 503 });
  }
}
