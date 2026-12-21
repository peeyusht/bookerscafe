import { handleSchedule } from '@vercel/schedules';
import { addDrafts, getCatalogue, getDrafts } from '@/lib/catalogue';
import { sendEmail, siteUrl } from '@/lib/email';
import { draftsFromTheme, themeOfWeek } from '@/lib/import';

export const maxDuration = 300;

// Private: only Vercel's scheduler can call it (see vercel.json). Every Monday, asks Claude for books
// on the theme of the week, keeps the ones found in the book databases as drafts, and emails the
// editor to review them. Nothing is published without the editor.
export const POST = handleSchedule(async ({ executionId }) => {
  const to = process.env.NEWSLETTER_EDITOR;
  if (!to) throw new Error('Newsletter editor is not set');
  const theme = themeOfWeek();
  const drafts = await getDrafts();
  if (drafts.length >= 60) return; // plenty waiting already; don't pile on more
  const r = await draftsFromTheme(theme, await getCatalogue(), drafts, 12);
  if (!r) throw new Error('Book suggestions failed');
  await addDrafts(r.docs);
  if (!r.docs.length) return;
  const ok = await sendEmail({
    to, idempotencyKey: `books-topup/${executionId}`,
    subject: `${r.docs.length} new book drafts to review`,
    text: `Claude suggested books for this week’s theme, “${theme}”, and these were found in the book databases:\n\n${r.docs.map((d) => `• ${d.title} by ${d.author}`).join('\n')}\n\nThey are drafts, so nothing is on the site yet. Read them, edit any that need it, and publish the good ones here:\n\n${siteUrl()}/admin/books`,
  });
  if (!ok) throw new Error('Top-up email failed');
});
