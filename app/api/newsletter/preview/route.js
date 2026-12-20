import { handleSchedule } from '@vercel/schedules';
import { sendEmail, siteUrl } from '@/lib/email';
import { approvalToken, isDue, issueDate, nextIssue, renderIssue } from '@/lib/newsletter';

// Private: only Vercel's scheduler can call it (see vercel.json). Emails the next issue to
// the editor on Thursday to check, and again on Friday to send.
export const POST = handleSchedule(async ({ executionId }) => {
  const to = process.env.NEWSLETTER_EDITOR;
  if (!to || !process.env.NEWSLETTER_SECRET) throw new Error('Newsletter editor or secret is not set');
  const issue = nextIssue();
  let mail = { subject: 'No Bookerscafe newsletter is ready', text: 'There is no issue for this Friday. Add one to lib/issues.js, or nothing will go out.' };
  if (issue) {
    mail = renderIssue(issue, {
      banner: {
        text: isDue(issue) ? 'Preview: only you have this. Readers get it after you approve it.' : `Preview: only you have this. You can send it to readers from ${issueDate(issue)}.`,
        label: isDue(issue) ? 'Review and send' : 'Open the approval page',
        url: `${siteUrl()}/newsletter/approve?t=${approvalToken(issue)}`,
      },
    });
    mail.subject = `[Preview] ${mail.subject}`;
  }
  if (!(await sendEmail({ to, ...mail, idempotencyKey: `newsletter-preview/${executionId}` }))) throw new Error('Preview email failed');
});
