import { handleSchedule } from '@vercel/schedules';
import { revalidateTag } from 'next/cache';
import { CATALOGUE_TAG, getCatalogueFresh } from '@/lib/catalogue';
import { sendEmail, siteUrl } from '@/lib/email';
import { RUN_HOUR } from '@/lib/engine-core';
import { describeDay, getEngineSettings, getRunsSince, runBookEngine } from '@/lib/engine';

export const maxDuration = 300;

const IST = 5.5 * 3600e3;

// Private: only Vercel's scheduler can call it (see vercel.json), every 2 hours. Runs the book engine;
// the 8 am run also emails the editor what the last day's runs published and what is waiting for them.
export const POST = handleSchedule(async ({ executionId }) => {
  await runBookEngine({ trigger: 'schedule', refresh: () => revalidateTag(CATALOGUE_TAG, { expire: 0 }) });
  const to = process.env.NEWSLETTER_EDITOR;
  if (!to || new Date(Date.now() + IST).getUTCHours() !== RUN_HOUR) return;
  const runs = (await getRunsSince(new Date(Date.now() - 24 * 3600e3))).filter((r) => !r.undone);
  const published = runs.reduce((n, r) => n + r.published.length, 0);
  const review = runs.reduce((n, r) => n + r.review.length, 0);
  if (!published && !review) return;
  const [settings, cat] = await Promise.all([getEngineSettings(), getCatalogueFresh()]);
  const ok = await sendEmail({
    to, idempotencyKey: `book-engine/${executionId}`,
    subject: `Book engine: ${published} published, ${review} waiting for you`,
    text: `${describeDay(runs, { bookCount: cat.books.length, settings })}\n\nSee every run, undo one, or add to the wishlist here:\n\n${siteUrl()}/admin/engine`,
  });
  if (!ok) throw new Error('Engine email failed');
});
