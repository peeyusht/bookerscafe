import { requireAdmin } from '@/lib/admin';
import { getCatalogue, getDrafts } from '@/lib/catalogue';
import { nameOf } from '@/lib/data';
import { isComplete } from '@/lib/import';
import Link from 'next/link';
import { AdminHead, Rows, Saved } from '@/components/admin-ui';
import { ActionForm, TickAll } from '@/components/admin-forms';
import { findCovers, publishDrafts } from '../../actions';

export const metadata = { title: 'Books' };
export const maxDuration = 300; // publishing many drafts copies each cover

export default async function Books({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = String(sp.q || '').trim();
  const [cat, drafts] = await Promise.all([getCatalogue(), getDrafts()]);
  const { books, genres, moods, languages } = cat;
  const match = (b) => `${b.title} ${b.author} ${b.isbn}`.toLowerCase().includes(q.toLowerCase());
  const shown = books.filter(match).reverse();
  const draftsShown = drafts.filter(match);
  return (<>
    <AdminHead title="Books" add={['/admin/books/new', 'Add a book']} more={['/admin/books/import', 'Import or suggest books']} />
    <Saved sp={sp} />
    <form className="row" role="search">
      <label htmlFor="aq" className="sr">Search books</label>
      <input id="aq" name="q" type="search" className="input" defaultValue={q} placeholder="Title, author or ISBN" />
      <button className="btn btn-line btn-sm">Search</button>
    </form>
    {draftsShown.length > 0 && (<section className="stack" style={{ gap: 8 }}>
      <h2 style={{ fontSize: 24 }}>Drafts to publish ({draftsShown.length})</h2>
      <p className="muted" style={{ margin: 0 }}>Hidden from the site until published. The genre, moods and summary are AI suggestions: read each one, open it to edit, then tick the ones that are right and publish them together.</p>
      <ActionForm action={publishDrafts} label="Publish ticked drafts" busy="Publishing… (copying covers)" small>
        <div><TickAll /></div>
        <div>{draftsShown.map((d) => {
          const done = isComplete(d, cat);
          return (
            <div key={d.isbn} className="row" style={{ alignItems: 'flex-start', gap: 12, borderTop: '1px solid var(--line)', padding: '14px 0', flexWrap: 'nowrap' }}>
              <input type="checkbox" name="isbn" value={d.isbn} disabled={!done} aria-label={`Publish ${d.title || d.isbn}`} style={{ marginTop: 5, width: 18, height: 18, flex: 'none' }} />
              <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                <Link href={`/admin/books/new?draft=${d.isbn}`} style={{ fontWeight: 600 }}>{d.title || `ISBN ${d.isbn}`}</Link>
                <br /><span className="muted" style={{ fontSize: 14 }}>{d.found ? `${d.author || 'Author unknown'} · ${d.genre ? nameOf(genres, d.genre) : 'no genre'} · ${d.language ? nameOf(languages, d.language) : 'language not in Categories'} · ${(d.moods ?? []).map((m) => nameOf(moods, m)).join(', ') || 'no moods'} · ISBN ${d.isbn}` : `Not found: type the details yourself · ISBN ${d.isbn}`}</span>
                {d.summary && <p style={{ margin: '6px 0 0', fontSize: 15 }}>{d.summary}</p>}
                {d.reason && <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>Why: {d.reason}{d.theme ? ` (suggested for “${d.theme}”)` : ''}</p>}
                {!done && d.found && <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>Open it to finish before publishing.</p>}
              </div>
            </div>);
        })}</div>
      </ActionForm>
    </section>)}
    {books.some((b) => !b.cover) && (<section className="stack" style={{ gap: 8 }}>
      <p className="muted" style={{ margin: 0 }}>Books without a cover: {books.filter((b) => !b.cover).length}. Covers are taken from Open Library only when its record has the same title and author.</p>
      <ActionForm action={findCovers} label="Find missing covers" busy="Finding covers… (about a minute)" small />
    </section>)}
    <p className="muted" style={{ margin: 0 }}>{shown.length} of {books.length} books, newest first</p>
    <Rows rows={shown.map((b) => [b.slug, `/admin/books/${b.slug}`, b.title, `${b.author} · ${nameOf(genres, b.genre)} · ${nameOf(languages, b.language)}`, `/book/${b.slug}`])} />
  </>);
}
