import { handleSchedule } from '@vercel/schedules';
import { revalidateTag } from 'next/cache';
import { CATALOGUE_TAG } from '@/lib/catalogue';
import { sendEmail, siteUrl } from '@/lib/email';
import { describeRun, runBookEngine } from '@/lib/engine';

export const maxDuration = 300;

// Private: only Vercel's scheduler can call it (see vercel.json), on Monday and Thursday mornings.
// Runs the book engine, then emails the editor what it published and what is waiting for them.
export const POST = handleSchedule(async ({ executionId }) => {
  const run = await runBookEngine({ trigger: 'schedule', refresh: () => revalidateTag(CATALOGUE_TAG, { expire: 0 }) });
  const to = process.env.NEWSLETTER_EDITOR;
  if (run.skipped || !to || !(run.published.length || run.review.length)) return;
  const ok = await sendEmail({
    to, idempotencyKey: `book-engine/${executionId}`,
    subject: `Book engine: ${run.published.length} published, ${run.review.length} waiting for you`,
    text: `${describeRun(run)}\n\nSee every run, undo one, or add to the wishlist here:\n\n${siteUrl()}/admin/engine`,
  });
  if (!ok) throw new Error('Engine email failed');
});
