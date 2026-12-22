import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { getIssues } from '@/lib/catalogue';
import { issueDate } from '@/lib/newsletter';
import { countConfirmed, countSent } from '@/lib/subscribers';
import { AdminHead, Saved } from '@/components/admin-ui';

export const metadata = { title: 'Newsletter' };

export default async function Issues({ searchParams }) {
  await requireAdmin();
  const issues = (await getIssues()).reverse();
  const [readers, sent] = await Promise.all([countConfirmed(), Promise.all(issues.map((i) => countSent(i.number)))]);
  const today = new Date().toISOString().slice(0, 10);
  return (<>
    <AdminHead kicker="Five books, every Friday" title="Newsletter" add={['/admin/issues/new', 'Write an issue']} />
    <Saved sp={await searchParams} />
    <div className="statgrid three">
      <div className="card stat blue"><p className="eyebrow muted">Confirmed readers</p><p className="statnum">{readers}</p></div>
      <div className="card stat orange"><p className="eyebrow muted">Issues written</p><p className="statnum">{issues.length}</p></div>
      <div className="card stat green"><p className="eyebrow muted">How it goes out</p><p className="small" style={{ margin: 0 }}>You get a preview by email on Thursday and Friday morning. Nothing goes to readers until you approve it, on or after its date.</p></div>
    </div>
    <section className="card">
      <h2>Issues</h2>
      {issues.length ? <div>{issues.map((i, k) => {
        const status = sent[k] > 0 ? ['ok', `Sent to ${sent[k]}`] : i.date < today ? ['warn', 'Date passed, not sent'] : ['plain', 'Coming up'];
        return (
          <div key={i.number} className="todo">
            <span className="issueno">{i.number}</span>
            <div style={{ flex: 1 }}><Link href={`/admin/issues/${i.number}`} style={{ fontWeight: 700 }}>{i.title}</Link><br /><span className="muted small">{issueDate(i)} · {i.subject}</span></div>
            <span className={`tag ${status[0]}`}>{status[1]}</span>
          </div>);
      })}</div> : <p className="muted" style={{ margin: 0 }}>No issues yet. <Link href="/admin/issues/new">Write the first one</Link>.</p>}
    </section>
  </>);
}
