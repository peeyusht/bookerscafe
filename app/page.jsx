import Link from 'next/link';
import { getCatalogue } from '@/lib/catalogue';
import { classes, hasBooks } from '@/lib/data';
import { NewsletterSoon, Shelf } from '@/components/ui';
import { NewsletterForm } from '@/components/forms';
import { newsletterReady } from '@/lib/subscribers';

// A friendlier heading for each genre's shelf; a genre added later falls back to its own name.
const SHELF_TITLES = {
  classics: 'Indian classics to start with',
  mythology: 'Epics, retold',
  thriller: 'Thrillers and mysteries',
  'literary-fiction': 'Modern Indian fiction',
  'non-fiction': 'Big ideas, true stories',
  science: 'Science, beyond the textbook',
};
const SPINE_HEIGHTS = [86, 100, 78, 92, 70, 96, 84, 100, 74, 90, 98, 80, 94, 76];
const SPINE_COLOURS = [['var(--green-500)', 'var(--ink)'], ['var(--orange-500)', 'var(--ink)'], ['var(--blue-600)', '#fff']];
const englishName = (code) => { try { return new Intl.DisplayNames(['en'], { type: 'language' }).of(code); } catch { return ''; } };

export default async function Home() {
  const { books, moods, languages, genres } = await getCatalogue();
  // Books come oldest first, so the newest are at the end.
  const newest = books.slice(-10).reverse();
  // Every genre with enough books gets a shelf, the biggest first: shelves grow as books are added.
  const shelves = genres
    .map((g) => ({ g, list: books.filter((b) => b.genre === g.slug) }))
    .filter((x) => x.list.length >= 3)
    .sort((a, b) => b.list.length - a.list.length)
    .slice(0, 4);
  // The hero's shelf: 14 books spread across the catalogue.
  const step = Math.max(1, Math.floor(books.length / 14));
  const spines = books.filter((_, i) => i % step === 0).slice(0, 14);
  const langs = languages.filter((l) => hasBooks(books, 'language', l.slug));

  return (
    <>
      <section className="homehero">
        <div className="wrap">
          <div className="copy">
            <p className="eyebrow">{books.length} books, hand-picked for Indian readers</p>
            <h1>Find your next book. By taste, by class, in your language.</h1>
            <p className="lead">Indian classics, modern fiction, mythology and big ideas, in {langs.length} languages. Every book comes with a short note on why to read it.</p>
            <div className="row">
              <Link href="/discover" className="btn btn-primary">Browse all {books.length} books</Link>
              <Link href="/quiz" className="btn btn-accent">Take the 2-minute taste quiz</Link>
            </div>
            <div className="chips">
              <span className="muted" style={{ fontSize: 14, marginRight: 4 }}>In the mood for</span>
              {moods.map((m) => <Link key={m.slug} href={`/mood/${m.slug}`} className="chip sm">{m.name}</Link>)}
            </div>
          </div>
          <div className="spines">
            <ul>
              {spines.map((b, i) => {
                const [bg, fg] = SPINE_COLOURS[i % 3];
                return <li key={b.slug} style={{ height: `${SPINE_HEIGHTS[i % SPINE_HEIGHTS.length]}%`, background: bg, color: fg }}><Link href={`/book/${b.slug}`} tabIndex={-1}>{b.title}</Link></li>;
              })}
            </ul>
            <div className="plank" aria-hidden="true" />
          </div>
        </div>
      </section>

      {langs.length > 1 && (
        <section className="wrap stack" style={{ paddingTop: 56, gap: 20 }}>
          <h2 style={{ fontSize: 32 }}>Read in your language</h2>
          <div className="langtiles">
            {langs.map((l) => (
              <Link key={l.slug} href={`/language/${l.slug}`} lang={l.code}>
                <b>{l.name}</b>
                <span lang="en">{englishName(l.code)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <Shelf kicker="Just added" title="New on the shelf" href="/discover?sort=new" books={newest} />
      {shelves.map(({ g, list }) => (
        <Shelf key={g.slug} kicker={g.name} title={SHELF_TITLES[g.slug] || g.name} href={`/genre/${g.slug}`} books={list.slice(0, 10)} />
      ))}

      <section className="dark" style={{ marginTop: 64 }}>
        <div className="wrap section" style={{ display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'center' }}>
          <div className="stack" style={{ flex: '1 1 420px', gap: 16 }}>
            <p className="eyebrow">Taste quiz</p>
            <h2 style={{ fontSize: 44, lineHeight: 1.05 }}>Tell us three books you loved. We’ll find more.</h2>
            <p style={{ fontSize: 19, margin: 0 }}>A few quick questions about mood and language. Every pick comes with a reason.</p>
            <Link href="/quiz" className="btn btn-accent" style={{ alignSelf: 'flex-start' }}>Start the quiz</Link>
          </div>
          <ol className="steps" style={{ flex: '1 1 420px' }}>
            <li><b style={{ color: 'var(--green-300)' }}>1</b>Pick three books you loved</li>
            <li><b>2</b>Choose a mood and a language</li>
            <li><b style={{ color: '#fff' }}>3</b>Get picks, each with a reason and buy links</li>
          </ol>
        </div>
      </section>

      <section className="wrap section" style={{ display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'center' }}>
        <div className="stack" style={{ flex: '1 1 420px', gap: 14 }}>
          <p className="eyebrow">For students and parents</p>
          <h2 style={{ fontSize: 44, lineHeight: 1.05 }}>Reading lists for every class</h2>
          <p className="lead">Books that go beyond the textbook, picked by subject. No accounts, no tracking of children.</p>
          <a href="https://betazai.com" style={{ fontWeight: 700 }}>Practise these topics on Betazai →</a>
        </div>
        <div className="classgrid" style={{ flex: '1 1 420px' }}>
          {classes.map((c) => <Link key={c} href={`/students/class-${c}`}>Class {c}</Link>)}
          <Link href="/students" className="on">All</Link>
        </div>
      </section>

      <section style={{ background: 'var(--orange-050)' }}>
        <div className="wrap section stack" style={{ alignItems: 'center', textAlign: 'center', maxWidth: 760, gap: 16 }}>
          <h2 style={{ fontSize: 44, lineHeight: 1.05 }}>Five books, every Friday</h2>
          <p className="lead">One theme, five picks and one Indian author to discover. Free, and easy to unsubscribe.</p>
          {newsletterReady() ? <NewsletterForm compact /> : <NewsletterSoon />}
        </div>
      </section>
    </>
  );
}
