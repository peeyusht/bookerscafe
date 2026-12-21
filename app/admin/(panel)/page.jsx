import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { getCatalogue, getDrafts, getIssues } from '@/lib/catalogue';
import { issueDate, nextIssue } from '@/lib/newsletter';
import { countConfirmed } from '@/lib/subscribers';

export default async function Admin() {
  await requireAdmin();
  const [{ books, lists }, issues, next, readers, drafts] = await Promise.all([getCatalogue(), getIssues(), nextIssue(), countConfirmed(), getDrafts()]);
  const cards = [
    ['Books', books.length, '/admin/books', 'Add a book'],
    ['Lists', lists.length, '/admin/lists', 'Add a list'],
    ['Newsletter issues', issues.length, '/admin/issues', 'Write an issue'],
  ];
  return (<>
    <h1 style={{ fontSize: 38 }}>Admin</h1>
    <p className="lead">{next ? `Next newsletter: issue ${next.number}, ${issueDate(next)}.` : 'No newsletter is ready for this Friday.'} Confirmed readers: {readers}.{drafts.length > 0 && <> <Link href="/admin/books">Drafts to finish: {drafts.length}</Link>.</>}</p>
    <div className="grid">{cards.map(([name, n, href, add]) => (
      <div key={name} className="card">
        <h2 style={{ fontSize: 22 }}><Link href={href}>{name}</Link></h2>
        <span style={{ fontSize: 32 }}>{n}</span>
        <div><Link href={`${href}/new`} className="btn btn-primary btn-sm">{add}</Link></div>
      </div>))}
    </div>
  </>);
}
