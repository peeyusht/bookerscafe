import Link from 'next/link';
import { getCatalogue } from '@/lib/catalogue';
import { nameOf } from '@/lib/data';
import { BookGrid } from '@/components/ui';
import { SortSelect } from '@/components/SortSelect';

export const metadata = { title: 'Browse books', description: 'Browse every book by language, kind of book and mood, with buy links to Amazon and Flipkart.' };

const PAGE = 24;
const SORTS = [['picks', 'Editors’ picks first'], ['new', 'Newest on the site'], ['title', 'Title A to Z']];
const KEYS = ['q', 'language', 'genre', 'mood', 'sort'];

// The browse address with one filter turned on, or off if it was already on.
function href(params, key, value) {
  const p = new URLSearchParams(params);
  p.delete('n');
  if (value === null || p.get(key) === value) p.delete(key); else p.set(key, value);
  const s = p.toString();
  return s ? `/discover?${s}` : '/discover';
}

const matches = (b, f, q) =>
  (!q || `${b.title} ${b.author} ${b.summary} ${b.moods.join(' ')} ${b.genre}`.toLowerCase().includes(q)) &&
  (!f.genre || b.genre === f.genre) &&
  (!f.mood || b.moods.includes(f.mood)) &&
  (!f.language || b.language === f.language);

export default async function Discover({ searchParams }) {
  const sp = await searchParams;
  const { books, moods, languages, genres } = await getCatalogue();
  const current = Object.fromEntries(KEYS.filter((k) => sp[k]).map((k) => [k, String(sp[k])]));
  const q = (current.q || '').trim().toLowerCase();
  const shown = Math.min(Math.max(Number(sp.n) || PAGE, PAGE), 500);

  let results = books.filter((b) => matches(b, current, q));
  if (current.sort === 'new') results = [...results].reverse(); // the catalogue comes oldest first
  if (current.sort === 'title') results = [...results].sort((a, b) => a.title.localeCompare(b.title, 'en-IN'));

  // Each option shows how many books it would give, with the other filters kept.
  const count = (key, value) => books.filter((b) => matches(b, { ...current, [key]: value }, q)).length;
  const groups = [['language', 'Language', languages], ['genre', 'Kind of book', genres], ['mood', 'Mood', moods]];
  const active = groups.filter(([key]) => current[key]).map(([key, , opts]) => ({ key, name: nameOf(opts, current[key]) }));
  const moreHref = `/discover?${new URLSearchParams({ ...current, n: String(shown + PAGE) })}`;

  return (
    <>
      <section className="band">
        <div className="wrap stack" style={{ padding: '40px 24px', gap: 16 }}>
          <h1 style={{ fontSize: 'clamp(34px, 5vw, 44px)' }}>{current.q ? `Results for “${current.q}”` : 'Browse all books'}</h1>
          <form action="/discover" className="row" role="search" style={{ maxWidth: 720, gap: 8 }}>
            {groups.filter(([key]) => current[key]).map(([key]) => <input key={key} type="hidden" name={key} value={current[key]} />)}
            <label htmlFor="dq" className="sr">Search books</label>
            <input id="dq" name="q" type="search" className="input" defaultValue={current.q || ''} placeholder="Search a title, author or mood" />
            <button className="btn btn-primary">Search</button>
          </form>
        </div>
      </section>

      <div className="wrap browse">
        <aside className="filters" aria-label="Filters">
          {groups.map(([key, label, opts]) => (
            <div key={key}>
              <h2>{label}</h2>
              <ul>
                {opts.map((o) => {
                  const n = count(key, o.slug);
                  const on = current[key] === o.slug;
                  if (!n && !on) return null;
                  return (
                    <li key={o.slug}>
                      <Link href={href(current, key, o.slug)} aria-current={on ? 'true' : undefined} lang={key === 'language' ? o.code : undefined}>
                        {o.name}<span lang="en">{n}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          <div className="quizbox">
            <b>Not sure what you want?</b>
            <span>Answer three questions and get picks with reasons.</span>
            <Link href="/quiz" className="btn btn-accent btn-sm" style={{ alignSelf: 'flex-start' }}>Take the quiz</Link>
          </div>
        </aside>

        <div className="results">
          <div className="toolbar">
            <p style={{ margin: 0, fontSize: 15 }} aria-live="polite"><b>{results.length}</b> {results.length === books.length ? 'books on the site' : `of ${books.length} books match`}</p>
            <SortSelect params={current} value={current.sort || 'picks'} options={SORTS} />
          </div>
          {(active.length > 0 || current.q) && (
            <div className="chips">
              {active.map((a) => <Link key={a.key} href={href(current, a.key, null)} className="activechip">{a.name} <span aria-hidden="true">×</span><span className="sr">, remove this filter</span></Link>)}
              {current.q && <Link href={href(current, 'q', null)} className="activechip">“{current.q}” <span aria-hidden="true">×</span><span className="sr">, clear the search</span></Link>}
              <Link href="/discover" style={{ fontSize: 14, fontWeight: 700 }}>Clear all</Link>
            </div>
          )}
          <BookGrid books={results.slice(0, shown)} />
          {results.length > shown && (
            <div className="stack" style={{ alignItems: 'center', gap: 8, paddingTop: 16 }}>
              <Link href={moreHref} scroll={false} className="btn btn-line">Show {Math.min(PAGE, results.length - shown)} more</Link>
              <span className="muted" style={{ fontSize: 14 }}>Showing {shown} of {results.length}</span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
