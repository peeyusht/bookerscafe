import Link from 'next/link';
import { coverColor } from '@/lib/data';

// The book's cover picture when it has one, otherwise a coloured block with the title.
export function Cover({ book, height = 220 }) {
  return (
    <Link href={`/book/${book.slug}`} className={book.cover ? 'cover photo' : 'cover'} style={{ background: coverColor(book), height }} aria-label={`${book.title} by ${book.author}`}>
      {book.cover ? <img src={book.cover} alt="" loading="lazy" decoding="async" /> : <><span>{book.title}</span><small>{book.author}</small></>}
    </Link>
  );
}

export function BuyButtons({ book }) {
  return (
    <div className="row" style={{ gap: 8 }}>
      <a href={`/go/${book.slug}/amazon`} rel="sponsored nofollow" className="btn btn-dark btn-sm" style={{ flex: '1 1 110px' }}>Buy on Amazon</a>
      <a href={`/go/${book.slug}/flipkart`} rel="sponsored nofollow" className="btn btn-line btn-sm" style={{ flex: '1 1 110px' }}>Flipkart</a>
    </div>
  );
}

export function BookCard({ book, reason }) {
  return (
    <article className="card">
      <Cover book={book} />
      <div>
        <h3 style={{ fontSize: 20 }}><Link href={`/book/${book.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>{book.title}</Link></h3>
        <span className="muted" style={{ fontSize: 14 }}>{book.author}</span>
      </div>
      {reason && <p className="reason">{reason}</p>}
      <BuyButtons book={book} />
    </article>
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
  return <div className="grid">{books.map((b) => <BookCard key={b.slug} book={b} />)}</div>;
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
