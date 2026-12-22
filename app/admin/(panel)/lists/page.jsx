import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { getCatalogue } from '@/lib/catalogue';
import { AdminHead, Saved, Thumb } from '@/components/admin-ui';

export const metadata = { title: 'Lists' };

export default async function Lists({ searchParams }) {
  await requireAdmin();
  const { books, lists } = await getCatalogue();
  const bySlug = new Map(books.map((b) => [b.slug, b]));
  return (<>
    <AdminHead kicker="Reading lists" title="Lists" add={['/admin/lists/new', 'Add a list']} />
    <Saved sp={await searchParams} />
    <p className="muted" style={{ margin: 0 }}>Each list is a page on the site with a short note on why to read every book. Lists of 5 books or more look best.</p>
    <div className="listgrid">{lists.map((l) => (
      <article key={l.slug} className="card">
        <div className="row" style={{ gap: 6 }}>
          {l.items.slice(0, 5).map(([s]) => bySlug.get(s) && <Thumb key={s} book={bySlug.get(s)} width={44} />)}
        </div>
        <p className="eyebrow">{l.tag}{l.classLevel ? ` · Class ${l.classLevel}` : ''}</p>
        <h2><Link href={`/admin/lists/${l.slug}`}>{l.title}</Link></h2>
        <div className="row between" style={{ alignItems: 'center' }}>
          <span className={`tag ${l.items.length < 5 ? 'warn' : 'ok'}`}>{l.items.length} {l.items.length === 1 ? 'book' : 'books'}{l.items.length < 5 ? ': add more' : ''}</span>
          <span className="small"><Link href={`/admin/lists/${l.slug}`}>Edit</Link> · <Link href={`/lists/${l.slug}`}>View</Link></span>
        </div>
      </article>))}
    </div>
  </>);
}
