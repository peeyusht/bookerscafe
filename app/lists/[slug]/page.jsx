import Link from 'next/link';
import { notFound } from 'next/navigation';
import { lists, getList } from '@/lib/data';
import { BuyButtons, Cover, PageHead, listBooks } from '@/components/ui';
export function generateStaticParams() { return lists.map((l) => ({ slug: l.slug })); }
export async function generateMetadata({ params }) { const { slug } = await params; const l = getList(slug); return l ? { title: l.title, description: l.intro } : {}; }
export default async function ListPage({ params }) {
  const { slug } = await params;
  const list = getList(slug);
  if (!list) notFound();
  return (<>
    <PageHead eyebrow={list.tag} title={list.title} lead={list.intro} />
    <section className="wrap" style={{ paddingBottom: 72 }}>
      <ol className="numbered">
        {listBooks(list).map(({ book, note }, i) => (
          <li key={book.slug}>
            <div style={{ width: 140 }}><Cover book={book} height={200} /></div>
            <div className="stack" style={{ flex: '1 1 320px', gap: 10 }}>
              <span className="muted" style={{ fontFamily: 'var(--serif)', fontSize: 22 }}>{i + 1}</span>
              <h2 style={{ fontSize: 26 }}><Link href={`/book/${book.slug}`} style={{ color: 'inherit' }}>{book.title}</Link></h2>
              <span className="muted">{book.author}</span>
              <p className="reason" style={{ maxWidth: 560 }}>{note}</p>
              <div style={{ maxWidth: 360 }}><BuyButtons book={book} /></div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  </>);
}
