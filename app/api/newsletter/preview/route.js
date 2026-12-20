import { handleSchedule } from '@vercel/schedules';
import { sendEmail, siteUrl } from '@/lib/email';
import { nextIssue, sendPreview } from '@/lib/newsletter';

// Private: only Vercel's scheduler can call it (see vercel.json). Emails the next issue to
// the editor on Thursday to check, and again on Friday to send.
export const POST = handleSchedule(async ({ executionId }) => {
  const to = process.env.NEWSLETTER_EDITOR;
  if (!to || !process.env.NEWSLETTER_SECRET) throw new Error('Newsletter editor or secret is not set');
  const idempotencyKey = `newsletter-preview/${executionId}`;
  const issue = await nextIssue();
  const ok = issue ? await sendPreview(issue, idempotencyKey) : await sendEmail({
    to, idempotencyKey, subject: 'No Bookerscafe newsletter is ready',
    text: `There is no issue for this Friday, so nothing will go out. Write one here:\n\n${siteUrl()}/admin/issues/new`,
  });
  if (!ok) throw new Error('Preview email failed');
});
