import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCatalogue } from '@/lib/catalogue';
import { BuyButtons, Cover, PageHead, listBooks } from '@/components/ui';
export async function generateStaticParams() { return (await getCatalogue()).lists.map((l) => ({ slug: l.slug })); }
export async function generateMetadata({ params }) { const { slug } = await params; const l = (await getCatalogue()).lists.find((x) => x.slug === slug); return l ? { title: l.title, description: l.intro } : {}; }
export default async function ListPage({ params }) {
  const { slug } = await params;
  const { books, lists } = await getCatalogue();
  const list = lists.find((l) => l.slug === slug);
  if (!list) notFound();
  return (<>
    <PageHead eyebrow={list.tag} title={list.title} lead={list.intro} />
    <section className="wrap" style={{ paddingBottom: 72 }}>
      <ol className="numbered">
        {listBooks(list, books).map(({ book, note }, i) => (
          <li key={book.slug}>
            <div style={{ width: 140 }}><Cover book={book} height={200} /></div>
            <div className="stack" style={{ flex: '1 1 320px', gap: 10 }}>
              <span className="muted" style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 24, color: 'var(--orange-700)' }}>{i + 1}</span>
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
