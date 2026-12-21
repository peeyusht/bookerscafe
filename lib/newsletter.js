import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getCatalogue, getIssues } from './catalogue';
import { authorSlug, coverColor } from './data';
import { sendEmail, siteUrl } from './email';

const todayInIndia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()); // YYYY-MM-DD
export const nextIssue = async () => (await getIssues()).find((i) => i.date >= todayInIndia());
export const isDue = (issue) => issue.date <= todayInIndia();
export const issueDate = (issue) => new Intl.DateTimeFormat('en-IN', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(issue.date));

// The approval link is the only key to sending, so it is signed and works for one issue.
const sign = (n) => createHmac('sha256', process.env.NEWSLETTER_SECRET).update(`approve:${n}`).digest('hex');
export const approvalToken = (issue) => `${issue.number}.${sign(issue.number)}`;
export async function issueFromToken(token) {
  if (!process.env.NEWSLETTER_SECRET || typeof token !== 'string') return null;
  const [n, sig = ''] = token.split('.');
  if (!/^\d{1,6}$/.test(n) || !/^[0-9a-f]{64}$/.test(sig)) return null;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(sign(n)))) return null;
  return (await getIssues()).find((i) => i.number === Number(n)) ?? null;
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const DISPLAY = "'Saira Condensed','Agency FB','Arial Narrow',Arial,sans-serif";
const SANS = 'Arial,Helvetica,sans-serif';

// Without a token (previews) the unsubscribe link opens the page but removes nobody.
export async function renderIssue(issue, { token, banner } = {}) {
  const { books } = await getCatalogue();
  const site = siteUrl();
  const leave = `${site}/newsletter/preferences${token ? `?t=${token}` : ''}`;
  const authorUrl = `${site}/author/${authorSlug(issue.author.name)}`;
  const picks = issue.picks.map(([slug, why]) => {
    const book = books.find((b) => b.slug === slug);
    if (!book) throw new Error(`Issue ${issue.number}: no book "${slug}"`);
    return { ...book, why, url: `${site}/book/${slug}` };
  });

  const html = `<!doctype html>
<html lang="en" dir="ltr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(issue.subject)}</title></head>
<body style="margin:0;padding:0;background:#F4F7FA;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(issue.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F7FA;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;">
${banner ? `<tr><td style="padding:20px 28px;background:#F7941E;border-radius:14px 14px 0 0;font:16px/1.5 ${SANS};color:#3A3A3C;">${esc(banner.text)}<br><a href="${esc(banner.url)}" style="color:#3A3A3C;font-weight:bold;">${esc(banner.label)}</a></td></tr>` : ''}
<tr><td style="padding:28px 28px 0;">
<a href="${site}"><img src="${site}/brand/logo.png" width="180" height="42" alt="Booker's Cafe" style="display:block;border:0;"></a>
<p style="margin:4px 0 0;font:14px/1.5 ${SANS};color:#5F6368;">Issue ${issue.number} · ${esc(issueDate(issue))}</p>
<h1 style="margin:24px 0 12px;font:bold 30px/1.2 ${DISPLAY};color:#3A3A3C;">${esc(issue.title)}</h1>
<p style="margin:0;font:17px/1.6 ${SANS};color:#3A3A3C;">${esc(issue.intro)}</p>
</td></tr>
${picks.map((b) => `<tr><td style="padding:24px 28px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="border-left:6px solid ${coverColor(b)};padding:2px 0 2px 16px;">
<h2 style="margin:0;font:bold 21px/1.3 ${DISPLAY};"><a href="${b.url}" style="color:#0F75BC;">${esc(b.title)}</a></h2>
<p style="margin:2px 0 8px;font:14px/1.5 ${SANS};color:#5F6368;">${esc(b.author)}</p>
<p style="margin:0;font:16px/1.6 ${SANS};color:#3A3A3C;">${esc(b.why)}</p>
</td></tr></table></td></tr>`).join('\n')}
<tr><td style="padding:32px 28px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#0A2F4F;border-radius:14px;padding:22px;">
<p style="margin:0 0 6px;font:bold 13px ${SANS};color:#FCB040;">An author worth knowing</p>
<h2 style="margin:0 0 8px;font:bold 22px/1.3 ${DISPLAY};color:#ffffff;">${esc(issue.author.name)}</h2>
<p style="margin:0 0 12px;font:16px/1.6 ${SANS};color:#C9D6E2;">${esc(issue.author.note)}</p>
<a href="${authorUrl}" style="font:bold 16px ${SANS};color:#FCB040;">See their books</a>
</td></tr></table></td></tr>
<tr><td style="padding:28px;font:13px/1.6 ${SANS};color:#5F6368;">
You get this because you signed up for the Friday newsletter at Bookerscafe. <a href="${leave}" style="color:#5F6368;">Unsubscribe</a><br>
We earn a commission when you buy through the Amazon and Flipkart links on our site, at no extra cost to you.
</td></tr>
</table></td></tr></table>
</body></html>`;

  const text = [
    banner && `${banner.text}\n${banner.label}: ${banner.url}\n\n---`,
    `${issue.title}\nBookerscafe, issue ${issue.number}, ${issueDate(issue)}`,
    issue.intro,
    ...picks.map((b) => `${b.title}, by ${b.author}\n${b.why}\n${b.url}`),
    `An author worth knowing: ${issue.author.name}\n${issue.author.note}\n${authorUrl}`,
    `You get this because you signed up for the Friday newsletter at Bookerscafe.\nUnsubscribe: ${leave}\n\nWe earn a commission when you buy through the Amazon and Flipkart links on our site, at no extra cost to you.`,
  ].filter(Boolean).join('\n\n');

  return { subject: issue.subject, html, text };
}

// Emails an issue to the editor only, with the link that approves it.
export async function sendPreview(issue, idempotencyKey) {
  const mail = await renderIssue(issue, {
    banner: {
      text: isDue(issue) ? 'Preview: only you have this. Readers get it after you approve it.' : `Preview: only you have this. You can send it to readers from ${issueDate(issue)}.`,
      label: isDue(issue) ? 'Review and send' : 'Open the approval page',
      url: `${siteUrl()}/newsletter/approve?t=${approvalToken(issue)}`,
    },
  });
  return sendEmail({ to: process.env.NEWSLETTER_EDITOR, ...mail, subject: `[Preview] ${mail.subject}`, idempotencyKey });
}
