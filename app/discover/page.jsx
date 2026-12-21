import Link from 'next/link';
import { getCatalogue } from '@/lib/catalogue';
import { BookGrid, PageHead } from '@/components/ui';

export const metadata = { title: 'Discover books', description: 'Browse books by genre, mood and language.' };

function href(params, key, value) {
  const p = new URLSearchParams(params);
  if (p.get(key) === value) p.delete(key); else p.set(key, value);
  const s = p.toString();
  return s ? `/discover?${s}` : '/discover';
}

export default async function Discover({ searchParams }) {
  const sp = await searchParams;
  const { books, moods, languages, genres } = await getCatalogue();
  const q = (sp.q || '').toString().trim().toLowerCase();
  const current = Object.fromEntries(['q', 'genre', 'mood', 'language'].filter((k) => sp[k]).map((k) => [k, String(sp[k])]));
  const results = books.filter((b) =>
    (!q || `${b.title} ${b.author} ${b.summary} ${b.moods.join(' ')} ${b.genre}`.toLowerCase().includes(q)) &&
    (!current.genre || b.genre === current.genre) &&
    (!current.mood || b.moods.includes(current.mood)) &&
    (!current.language || b.language === current.language));

  const groups = [['genre', 'Genre', genres], ['mood', 'Mood', moods], ['language', 'Language', languages]];
  return (
    <>
      <PageHead eyebrow="Discover" title={q ? `Results for “${sp.q}”` : 'Discover books'} lead={`${results.length} of ${books.length} books`} />
      <section className="wrap stack" style={{ paddingBottom: 72, gap: 28 }}>
        <form action="/discover" className="row" role="search">
          <label htmlFor="dq" className="sr">Search books</label>
          <input id="dq" name="q" type="search" className="input" defaultValue={sp.q || ''} placeholder="Search a title, author or mood" />
          <button className="btn btn-primary">Search</button>
        </form>
        {groups.map(([key, label, opts]) => (
          <div key={key} className="stack" style={{ gap: 10 }}>
            <h2 style={{ fontSize: 18, fontFamily: 'var(--sans)' }}>{label}</h2>
            <div className="row" style={{ gap: 8 }}>
              {opts.map((o) => <Link key={o.slug} href={href(current, key, o.slug)} className={`chip${current[key] === o.slug ? ' on' : ''}`} style={{ fontSize: 14, padding: '8px 14px' }}>{o.name}</Link>)}
            </div>
          </div>
        ))}
        <BookGrid books={results} />
      </section>
    </>
  );
}
