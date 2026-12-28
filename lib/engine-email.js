// The book engine's daily email: what the last day's runs published, and what is waiting for the editor.
import { DISPLAY, SANS, esc } from './email-html.js';
import { DRAFTS_MAX, fastStart, plural } from './engine-core.js';

export function renderDay(runs, { bookCount, settings, site }) {
  const done = runs.filter((r) => !r.undone);
  const published = done.flatMap((r) => r.published);
  const review = done.flatMap((r) => r.review);
  const dropped = done.flatMap((r) => r.dropped ?? []).length;
  const fast = fastStart(settings, bookCount);
  const n = (x) => x.toLocaleString('en-IN');

  const subject = `Book engine: ${published.length} published, ${review.length} waiting for you`;
  const headline = published.length ? `${plural(published.length, 'new book')} on the site` : 'No new books today';
  const progress = fast ? `The site now has ${n(bookCount)} books, on the way to ${n(settings.goal)} at ${settings.perDay} a day.` : `The site has ${n(bookCount)} books.`;
  const droppedNote = dropped ? `${plural(dropped, 'book')} failed a check and ${dropped === 1 ? 'was' : 'were'} not kept, because ${DRAFTS_MAX} drafts are already waiting. Publishing or deleting drafts makes room.` : '';
  const bookUrl = (b) => b.slug && `${site}/book/${encodeURIComponent(b.slug)}`;
  const draftUrl = (b) => `${site}/admin/books/new?draft=${encodeURIComponent(b.isbn)}`;
  const engineUrl = `${site}/admin/engine`;

  const by = (b) => (b.author ? `, by ${b.author}` : '');
  const text = [
    `${headline}\n${progress}`,
    review.length && `WAITING FOR YOU IN DRAFTS (${review.length})\n\n${review.map((b) => `- ${b.title}${by(b)}\n  ${b.reason}`).join('\n')}`,
    droppedNote,
    published.length && `PUBLISHED IN THE LAST DAY (${published.length})\n\n${published.map((b, i) => `${i + 1}. ${b.title}${by(b)}`).join('\n')}`,
    `See every run, undo one, or add to the wishlist here:\n${engineUrl}`,
  ].filter(Boolean).join('\n\n');

  const heading = (label, count) => `<h2 style="margin:0 0 8px;font:bold 20px/1.3 ${DISPLAY};color:#3A3A3C;">${label} <span style="color:#5F6368;font-weight:normal;">(${count})</span></h2>`;
  const title = (b, url) => (url ? `<a href="${esc(url)}" style="color:#0F75BC;font-weight:bold;text-decoration:none;">${esc(b.title)}</a>` : `<strong>${esc(b.title)}</strong>`);
  const author = (b) => (b.author ? `<br><span style="font-size:14px;color:#5F6368;">${esc(b.author)}</span>` : '');
  const table = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>`;
  const cell = `border-top:1px solid #E3E8ED;padding:9px 0;font:16px/1.4 ${SANS};color:#3A3A3C;vertical-align:top;`;
  const done100 = Math.max(1, Math.min(100, Math.round((bookCount / settings.goal) * 100)));

  const html = `<!doctype html>
<html lang="en" dir="ltr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#F4F7FA;">
<div style="display:none;max-height:0;overflow:hidden;">${esc(progress)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F7FA;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:14px;">
<tr><td style="padding:28px 28px 0;">
<a href="${esc(site)}"><img src="${esc(site)}/brand/logo.png" width="180" height="42" alt="Booker's Cafe" style="display:block;border:0;"></a>
<h1 style="margin:24px 0 8px;font:bold 30px/1.2 ${DISPLAY};color:#3A3A3C;">${esc(headline)}</h1>
<p style="margin:0;font:16px/1.6 ${SANS};color:#3A3A3C;">${esc(progress)}</p>
${fast ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:14px;background:#E3E8ED;border-radius:4px;"><tr><td style="font-size:0;line-height:0;"><table role="presentation" width="${done100}%" cellpadding="0" cellspacing="0"><tr><td height="8" style="height:8px;background:#F7941E;border-radius:4px;font-size:0;line-height:0;">&nbsp;</td></tr></table></td></tr></table>` : ''}
</td></tr>
${review.length ? `<tr><td style="padding:28px 28px 0;">${table(`<tr><td style="background:#FFF6EA;border-radius:14px;padding:18px 20px 10px;">
${heading('Waiting for you in drafts', review.length)}
${table(review.map((b) => `<tr><td style="${cell}border-top-color:#F3DFC3;">${title(b, draftUrl(b))}${author(b)}<br><span style="font-size:14px;">${esc(b.reason)}</span></td></tr>`).join('\n'))}
</td></tr>`)}</td></tr>` : ''}
${droppedNote ? `<tr><td style="padding:16px 28px 0;font:14px/1.6 ${SANS};color:#5F6368;">${esc(droppedNote)}</td></tr>` : ''}
${published.length ? `<tr><td style="padding:28px 28px 0;">
${heading('Published in the last day', published.length)}
${table(published.map((b, i) => `<tr><td width="34" style="${cell}width:34px;font-size:14px;line-height:22px;color:#5F6368;">${i + 1}</td><td style="${cell}">${title(b, bookUrl(b))}${author(b)}</td></tr>`).join('\n'))}
</td></tr>` : ''}
<tr><td style="padding:28px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="background:#0A2F4F;border-radius:8px;"><a href="${esc(engineUrl)}" style="display:inline-block;padding:12px 22px;font:bold 16px ${SANS};color:#ffffff;text-decoration:none;">Open the book engine</a></td></tr></table>
<p style="margin:10px 0 0;font:14px/1.6 ${SANS};color:#5F6368;">See every run, undo one, or add to the wishlist.</p>
</td></tr>
</table></td></tr></table>
</body></html>`;

  return { subject, text, html };
}
