import Link from 'next/link';
import { getCatalogue } from '@/lib/catalogue';
import { classes } from '@/lib/data';
import { BookCard, ListCard, NewsletterSoon } from '@/components/ui';
import { NewsletterForm } from '@/components/forms';
import { newsletterReady } from '@/lib/subscribers';

export default async function Home() {
  const { books, lists, moods, languages } = await getCatalogue();
  const getBook = (slug) => books.find((b) => b.slug === slug);
  const hero = ['the-god-of-small-things', 'godaan', 'train-to-pakistan'].map(getBook).filter(Boolean);
  const picks = [
    ['sacred-games', 'Same sharp look at power and class, on a bigger Mumbai canvas.'],
    ['serious-men', 'Dark, funny satire of a man gaming a rigged system.'],
    ['the-god-of-small-things', 'Another Booker winner about family, caste and a changing India.'],
  ].filter(([slug]) => getBook(slug));
  return (
    <>
      <section className="wrap hero">
        <div className="stack" style={{ flex: '999 1 520px', minWidth: 0, gap: 24 }}>
          <p className="eyebrow">Curated reading for India</p>
          <h1>Find your next book. By taste, by class, in your language.</h1>
          <p className="lead">Hand-picked lists and a 2-minute taste quiz. Indian authors, regional languages and reading for every class, with buy links to Amazon and Flipkart.</p>
          <form action="/discover" className="row" role="search">
            <label htmlFor="q" className="sr">Search books</label>
            <input id="q" name="q" type="search" className="input" placeholder="Search a title, author or mood" />
            <button className="btn btn-primary">Search</button>
          </form>
          <Link href="/quiz" className="btn btn-accent" style={{ alignSelf: 'flex-start' }}>Take the taste quiz →</Link>
        </div>
        <div className="stackcovers" aria-hidden="true">
          {hero.map((b, i) => (
            <div key={b.slug} className="cover" style={{ background: ['var(--green-500)', 'var(--orange-500)', 'var(--blue-500)'][i], color: i === 2 ? '#fff' : '#1B1B1B', left: `${8 + i * 24}%`, top: [50, 10, 80][i], transform: `rotate(${[-8, 3, 9][i]}deg)` }}>
              <span>{b.title}</span><small>{b.author}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="band">
        <div className="wrap stack" style={{ padding: '48px 24px' }}>
          <h2 style={{ fontSize: 28 }}>Browse by mood</h2>
          <div className="row">{moods.map((m) => <Link key={m.slug} href={`/mood/${m.slug}`} className="chip">{m.name}</Link>)}</div>
          <h2 style={{ fontSize: 28, marginTop: 12 }}>Read in your language</h2>
          <div className="row">{languages.map((l) => <Link key={l.slug} href={`/language/${l.slug}`} className="chip on">{l.name}</Link>)}</div>
        </div>
      </section>

      <section className="wrap section stack" style={{ gap: 32 }}>
        <div className="row between"><h2 style={{ fontSize: 40 }}>Lists worth reading</h2><Link href="/lists" style={{ fontWeight: 600 }}>See all lists →</Link></div>
        <div className="grid">{lists.map((l, i) => <ListCard key={l.slug} list={l} i={i} />)}</div>
      </section>

      <section className="dark">
        <div className="wrap section" style={{ display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'center' }}>
          <div className="stack" style={{ flex: '1 1 380px' }}>
            <h2 style={{ fontSize: 40 }}>Tell us three books you loved. We’ll find more.</h2>
            <p style={{ fontSize: 18, margin: 0 }}>A few quick questions about mood and language. Every pick comes with a one-line reason.</p>
            <Link href="/quiz" className="btn btn-accent" style={{ alignSelf: 'flex-start' }}>Start the quiz</Link>
          </div>
          <ol className="steps" style={{ flex: '1 1 380px' }}>
            <li><b>1</b>Pick three books you loved</li>
            <li><b>2</b>Choose your mood and language</li>
            <li><b>3</b>Get picks, each with a reason and buy links</li>
          </ol>
        </div>
      </section>

      {picks.length > 0 && <section className="wrap section stack" style={{ gap: 32 }}>
        <h2 style={{ fontSize: 40 }}>Because you liked <em>The White Tiger</em></h2>
        <div className="grid">{picks.map(([s, r]) => <BookCard key={s} book={getBook(s)} reason={r} />)}</div>
      </section>}

      <section className="band">
        <div className="wrap section" style={{ display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'center' }}>
          <div className="stack" style={{ flex: '1 1 420px', gap: 16 }}>
            <p className="eyebrow">For students and parents</p>
            <h2 style={{ fontSize: 40 }}>Reading lists for every class</h2>
            <p className="lead">Books that go beyond the textbook, picked by subject. Set up by a parent, with no tracking of children.</p>
            <a href="https://betazai.com" style={{ fontWeight: 600 }}>Practise these topics on Betazai →</a>
          </div>
          <div className="classgrid" style={{ flex: '1 1 420px' }}>
            {classes.map((c) => <Link key={c} href={`/students/class-${c}`}>Class {c}</Link>)}
            <Link href="/students" className="on">All</Link>
          </div>
        </div>
      </section>

      <section className="wrap section stack" style={{ alignItems: 'center', textAlign: 'center' }}>
        <h2 style={{ fontSize: 40 }}>Five books, every Friday</h2>
        <p className="lead">One theme, five picks and one Indian author to discover. Free, and easy to unsubscribe.</p>
        {newsletterReady() ? <NewsletterForm compact /> : <NewsletterSoon />}
      </section>
    </>
  );
}
