import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCatalogue } from '@/lib/catalogue';
import { similarBooks, nameOf, authorSlug } from '@/lib/data';
import { BuyButtons, Cover, ListCard, Shelf } from '@/components/ui';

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
  const byAuthor = books.filter((b) => b.author === book.author && b.slug !== book.slug);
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
      <nav aria-label="Breadcrumb" className="wrap crumbs">
        <Link href="/">Home</Link> / <Link href={`/genre/${book.genre}`}>{nameOf(genres, book.genre)}</Link> / <span>{book.title}</span>
      </nav>
      <section className="wrap bookhero">
        <div style={{ flex: '0 1 340px', minWidth: 220 }}><Cover book={book} big /></div>
        <div className="stack" style={{ flex: '1 1 480px', minWidth: 0, gap: 22 }}>
          <div className="stack" style={{ gap: 8 }}>
            <p className="eyebrow"><Link href={`/genre/${book.genre}`} style={{ color: 'inherit' }}>{nameOf(genres, book.genre)}</Link> · <Link href={`/language/${book.language}`} style={{ color: 'inherit' }}>{nameOf(languages, book.language)}</Link></p>
            <h1 style={{ fontSize: 'clamp(38px, 5vw, 56px)', lineHeight: 1 }}>{book.title}</h1>
            <p style={{ margin: 0, fontSize: 19 }}>by <Link href={`/author/${authorSlug(book.author)}`} style={{ fontWeight: 700 }}>{book.author}</Link></p>
          </div>
          {book.summary && <p style={{ margin: 0, fontSize: 19, lineHeight: 1.55 }}>{book.summary}</p>}
          <div className="chips">
            {book.moods.map((m) => <Link key={m} href={`/mood/${m}`} className="chip sm tint">{nameOf(moods, m)}</Link>)}
          </div>
          <div className="buybox">
            <BuyButtons book={book} big />
            <p className="muted" style={{ margin: 0, fontSize: 14 }}>Affiliate links: we earn a small commission if you buy, at no extra cost to you. <Link href="/affiliate-disclosure">How this works</Link></p>
          </div>
          <dl className="facts">
            <div><dt>Language</dt><dd>{nameOf(languages, book.language)}</dd></div>
            <div><dt>Kind of book</dt><dd>{nameOf(genres, book.genre)}</dd></div>
            {book.isbn && <div><dt>ISBN</dt><dd>{book.isbn}</dd></div>}
          </dl>
        </div>
      </section>
      <Shelf title={`If you liked ${book.title}`} books={similarBooks(book, books, 10)} />
      <Shelf title={`More by ${book.author}`} href={`/author/${authorSlug(book.author)}`} books={byAuthor} />
      {inLists.length > 0 && (
        <section className="wrap section stack" style={{ gap: 20 }}>
          <h2 style={{ fontSize: 32 }}>Appears in these lists</h2>
          <div className="grid">{inLists.map((l, i) => <ListCard key={l.slug} list={l} i={i} />)}</div>
        </section>
      )}
      <div style={{ height: 56 }} />
    </>
  );
}
