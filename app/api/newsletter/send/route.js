import { randomUUID } from 'node:crypto';
import { sendBatch, siteUrl } from '@/lib/email';
import { isDue, issueDate, issueFromToken, renderIssue } from '@/lib/newsletter';
import { claimReaders, newsletterReady, releaseReaders } from '@/lib/subscribers';

export const maxDuration = 300;
const BATCH = 25; // small, so a daily limit is used up rather than refusing one large batch

const fail = (error, status) => Response.json({ error }, { status });

// Sends an approved issue. Each reader is claimed before sending, so a second click,
// or carrying on after a limit, never emails anyone twice.
export async function POST(req) {
  const issue = await issueFromToken((await req.json().catch(() => null))?.token);
  if (!issue) return fail('This link is not valid. Please use the link in your latest preview.', 400);
  if (!newsletterReady()) return fail('The database or email is not set up.', 503);
  if (!isDue(issue)) return fail(`This issue can be sent from ${issueDate(issue)}.`, 409);

  const site = siteUrl();
  const stopAt = Date.now() + 240_000;
  let sent = 0;
  try {
    while (Date.now() < stopAt) {
      const sendId = randomUUID();
      const readers = await claimReaders(issue.number, sendId, BATCH);
      if (!readers.length) {
        return sent ? Response.json({ ok: true, sent }) : fail('Everyone who confirmed already has this issue.', 409);
      }
      const result = await sendBatch(await Promise.all(readers.map(async ({ _id, token }) => ({
        to: _id,
        ...await renderIssue(issue, { token }),
        headers: { 'List-Unsubscribe': `<${site}/api/unsubscribe?t=${token}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
      }))), `batch-newsletter-${issue.number}/${sendId}`);
      if (result === 'unknown') {
        return fail(`Sent to ${sent}. Resend stopped answering during the next ${readers.length}, so check those in Resend. Press the button again to send the rest.`, 502);
      }
      if (result !== 'sent') {
        await releaseReaders(sendId);
        return fail(result === 'limit'
          ? `Sent to ${sent}. Resend’s sending limit was reached. Open this page again tomorrow to send the rest.`
          : `Sent to ${sent}, then Resend refused the next batch. Press the button again to retry the rest.`, 503);
      }
      sent += readers.length;
    }
    return fail(`Sent to ${sent} so far. Press the button again to send the rest.`, 503);
  } catch (err) {
    console.error('Newsletter send failed:', err.code || err.name);
    return fail(`Sent to ${sent}, then something went wrong. Press the button again to send the rest.`, 503);
  }
}
