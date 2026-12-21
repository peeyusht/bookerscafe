import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCatalogue } from '@/lib/catalogue';
import { similarBooks, nameOf, authorSlug } from '@/lib/data';
import { BookCard, BuyButtons, Cover, ListCard } from '@/components/ui';

export async function generateStaticParams() { return (await getCatalogue()).books.map((b) => ({ slug: b.slug })); }

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const b = (await getCatalogue()).books.find((x) => x.slug === slug);
  if (!b) return {};
  // A shared link shows the cover when there is one, otherwise the site's own picture.
  const share = b.cover ? { openGraph: { siteName: 'Bookerscafe', type: 'book', locale: 'en_IN', images: [{ url: b.cover, alt: `Cover of ${b.title}` }] }, twitter: { card: 'summary', images: [b.cover] } } : {};
  return { title: `${b.title} by ${b.author}`, description: b.summary, ...share };
}

export default async function BookPage({ params }) {
  const { slug } = await params;
  const { books, lists, moods, genres, languages } = await getCatalogue();
  const book = books.find((b) => b.slug === slug);
  if (!book) notFound();
  const inLists = lists.filter((l) => l.items.some(([s]) => s === book.slug));
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: book.title,
    ...(book.cover && { image: book.cover }),
    author: { '@type': 'Person', name: book.author },
    isbn: book.isbn,
    inLanguage: languages.find((l) => l.slug === book.language)?.code,
    description: book.summary,
    url: `https://www.bookerscafe.com/book/${book.slug}`,
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <section className="wrap section booklayout">
        <div style={{ flex: '0 1 280px', minWidth: 220 }}><Cover book={book} height={400} /></div>
        <div className="stack" style={{ flex: '1 1 420px' }}>
          <p className="eyebrow"><Link href={`/genre/${book.genre}`}>{nameOf(genres, book.genre)}</Link></p>
          <h1 style={{ fontSize: 'clamp(34px, 5vw, 48px)' }}>{book.title}</h1>
          <p style={{ margin: 0, fontSize: 18 }}>by <Link href={`/author/${authorSlug(book.author)}`}>{book.author}</Link></p>
          <p className="lead">{book.summary}</p>
          <div className="row" style={{ gap: 8 }}>
            {book.moods.map((m) => <Link key={m} href={`/mood/${m}`} className="chip" style={{ fontSize: 14, padding: '7px 12px' }}>{nameOf(moods, m)}</Link>)}
            <Link href={`/language/${book.language}`} className="chip on" style={{ fontSize: 14, padding: '7px 12px' }}>{nameOf(languages, book.language)}</Link>
          </div>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>ISBN {book.isbn}</p>
          <div style={{ maxWidth: 420 }}><BuyButtons book={book} /></div>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>We may earn a commission from these links. <Link href="/affiliate-disclosure">How this works</Link></p>
        </div>
      </section>
      <section className="band"><div className="wrap section stack" style={{ gap: 28 }}>
        <h2 style={{ fontSize: 32 }}>More like this</h2>
        <div className="grid">{similarBooks(book, books).map((b) => <BookCard key={b.slug} book={b} />)}</div>
      </div></section>
      {inLists.length > 0 && (
        <section className="wrap section stack" style={{ gap: 28 }}>
          <h2 style={{ fontSize: 32 }}>Appears in these lists</h2>
          <div className="grid">{inLists.map((l, i) => <ListCard key={l.slug} list={l} i={i} />)}</div>
        </section>
      )}
    </>
  );
}
