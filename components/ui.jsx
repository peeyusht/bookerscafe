import Link from 'next/link';
import { coverStyle } from '@/lib/data';

// The book's cover picture when it has one, otherwise a block in a brand colour with the title.
// Without a height it takes the 2:3 shape of a book.
export function Cover({ book, height, big = false }) {
  const size = height ? { height } : { aspectRatio: '2 / 3' };
  return (
    <Link href={`/book/${book.slug}`} className={`${book.cover ? 'cover photo' : 'cover'}${big ? ' big' : ''}`} style={{ ...coverStyle(book), ...size }} aria-label={`${book.title} by ${book.author}`}>
      {book.cover ? <img src={book.cover} alt="" loading="lazy" decoding="async" /> : <><span>{book.title}</span><small>{book.author}</small></>}
    </Link>
  );
}

export function BuyButtons({ book, big = false }) {
  const size = big ? 'btn' : 'btn btn-sm';
  return (
    <div className="row" style={{ gap: big ? 12 : 8 }}>
      <a href={`/go/${book.slug}/amazon`} rel="sponsored nofollow" className={`${size} ${big ? 'btn-primary' : 'btn-dark'}`} style={{ flex: '1 1 110px' }}>{big ? 'Buy on Amazon.in' : 'Amazon'}</a>
      <a href={`/go/${book.slug}/flipkart`} rel="sponsored nofollow" className={`${size} btn-line`} style={{ flex: '1 1 110px' }}>{big ? 'Buy on Flipkart' : 'Flipkart'}</a>
    </div>
  );
}

// A book in a grid: cover, title, author, its one-line summary (or a reason) and buy links.
export function BookCard({ book, reason }) {
  const line = reason || book.summary;
  return (
    <article className="bookcard">
      <Cover book={book} />
      <div className="stack" style={{ gap: 0 }}>
        <Link href={`/book/${book.slug}`} className="booktitle">{book.title}</Link>
        <span className="muted" style={{ fontSize: 14 }}>{book.author}</span>
      </div>
      {line && <p className={reason ? 'reason' : 'blurb'}>{line}</p>}
      <BuyButtons book={book} />
    </article>
  );
}

// A row of books that scrolls sideways, with a heading and a link to the whole shelf.
export function Shelf({ kicker, title, href, books, notes = {} }) {
  if (!books.length) return null;
  return (
    <section className="wrap shelfblock">
      <div className="shelfhead">
        <div className="stack" style={{ gap: 4 }}>
          {kicker && <span className="eyebrow blue">{kicker}</span>}
          <h2>{title}</h2>
        </div>
        {href && <Link href={href} className="more">See the whole shelf →</Link>}
      </div>
      <ul className="shelfrow">
        {books.map((b) => (
          <li key={b.slug}>
            <Cover book={b} height={244} />
            <Link href={`/book/${b.slug}`} className="booktitle">{b.title}</Link>
            <span className="muted" style={{ fontSize: 14 }}>{notes[b.slug] || b.author}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// The brand's bookshelf: green, orange and blue spines with white stitch marks, as in the logo.
const SPINES = ['var(--green-500)', 'var(--orange-500)', 'var(--blue-600)'];
const HEIGHTS = [[100, 88, 94], [90, 100, 84], [86, 94, 100], [96, 84, 90]];

export function ListCard({ list, i = 0 }) {
  const heights = HEIGHTS[i % HEIGHTS.length];
  return (
    <Link href={`/lists/${list.slug}`} className="card" style={{ textDecoration: 'none', color: 'inherit' }}>
      <div aria-hidden="true" style={{ display: 'flex', gap: 6, height: 110, alignItems: 'flex-end', background: 'var(--surface-100)', borderRadius: 'var(--radius-md)', padding: '12px 12px 0' }}>
        {SPINES.map((c, n) => (
          <div key={c} style={{ width: 34, height: `${heights[n]}%`, borderRadius: 'var(--radius-sm) var(--radius-sm) 0 0', background: c, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 10 }}>
            <span style={{ width: 16, height: 3, borderRadius: 2, background: '#fff' }} />
          </div>
        ))}
      </div>
      <span className="eyebrow" style={{ fontSize: 13 }}>{list.tag}</span>
      <span style={{ fontFamily: 'var(--display)', fontWeight: 700, fontSize: 24, lineHeight: 1.15 }}>{list.title}</span>
      <span className="muted" style={{ fontSize: 14 }}>{list.items.length} books</span>
    </Link>
  );
}

export function BookGrid({ books }) {
  if (!books.length) return <p className="muted">No books match yet. Try another filter.</p>;
  return <div className="bookgrid">{books.map((b) => <BookCard key={b.slug} book={b} />)}</div>;
}

export function listBooks(list, books) {
  return list.items.map(([slug, note]) => ({ book: books.find((b) => b.slug === slug), note })).filter((x) => x.book);
}

// Shown in place of NewsletterForm until the database and email sender are connected.
export function NewsletterSoon() {
  return <p className="notice" style={{ margin: 0 }}>Coming soon. Newsletter sign-ups aren’t open yet.</p>;
}

export function PageHead({ eyebrow, title, lead }) {
  return (
    <section className="wrap" style={{ padding: '56px 24px 24px' }}>
      <div className="stack" style={{ gap: 14 }}>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 style={{ fontSize: 'clamp(34px, 5vw, 48px)' }}>{title}</h1>
        {lead && <p className="lead">{lead}</p>}
      </div>
    </section>
  );
}
