import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { getCatalogue, getIssues } from '@/lib/catalogue';
import { authorsOf } from '@/lib/data';
import { approvalToken } from '@/lib/newsletter';
import { countSent } from '@/lib/subscribers';
import { ActionForm, BookRows } from '@/components/admin-forms';
import { AdminHead, DeleteBox } from '@/components/admin-ui';
import { deleteIssue, emailPreview, saveIssue } from '../../../actions';

export const metadata = { title: 'Edit issue', referrer: 'no-referrer' };

// The first Friday after the newest issue, or after today.
function nextFriday(last) {
  const d = new Date(Math.max(last ? +new Date(last) : 0, Date.now()));
  do d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== 5);
  return d.toISOString().slice(0, 10);
}

// /admin/issues/new adds an issue.
export default async function EditIssue({ params }) {
  await requireAdmin();
  const { number } = await params;
  const [{ books }, issues] = await Promise.all([getCatalogue(), getIssues()]);
  const issue = number === 'new' ? null : issues.find((i) => String(i.number) === number);
  if (number !== 'new' && !issue) notFound();
  const sent = issue ? await countSent(issue.number) : 0;
  return (<>
    <AdminHead kicker="Newsletter" title={issue ? `Issue ${issue.number}: ${issue.title}` : 'Write an issue'} />
    {sent > 0 && <p className="notice" style={{ margin: 0 }}>This issue has already gone to readers. Changes only affect anyone it is sent to from now on.</p>}
    {issue && (
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <ActionForm action={emailPreview} label="Email me a preview" busy="Sending…" small><input type="hidden" name="id" value={issue.number} /></ActionForm>
        {process.env.NEWSLETTER_SECRET && <a href={`/newsletter/approve?t=${approvalToken(issue)}`} className="btn btn-line btn-sm">View and approve</a>}
      </div>
    )}
    <ActionForm action={saveIssue} label={issue ? 'Save changes' : 'Add issue'}>
      {issue && <input type="hidden" name="editing" value={issue.number} />}
      <label className="field">Friday it goes out<input className="input" type="date" name="date" required defaultValue={issue?.date ?? nextFriday(issues.at(-1)?.date)} /></label>
      <label className="field">Email subject<input className="input" name="subject" required maxLength={120} defaultValue={issue?.subject} /></label>
      <label className="field">Line shown after the subject in the inbox<input className="input" name="preview" required maxLength={200} defaultValue={issue?.preview} /></label>
      <label className="field">Heading<input className="input" name="title" required maxLength={120} defaultValue={issue?.title} /></label>
      <label className="field">Introduction<textarea className="input" name="intro" rows={4} required maxLength={800} defaultValue={issue?.intro} /></label>
      <BookRows books={books.map((b) => ({ slug: b.slug, title: b.title, author: b.author }))} initial={issue?.picks} fixed={5} />
      <label className="field">Author worth knowing
        <select className="input" name="authorName" required defaultValue={issue?.author.name ?? ''}><option value="">Choose an author</option>{authorsOf(books).map((a) => <option key={a.slug} value={a.name}>{a.name}</option>)}</select>
      </label>
      <label className="field">About the author<textarea className="input" name="authorNote" rows={4} required maxLength={800} defaultValue={issue?.author.note} /></label>
    </ActionForm>
    {issue && !sent && <DeleteBox action={deleteIssue} id={issue.number} what="this issue" />}
  </>);
}
