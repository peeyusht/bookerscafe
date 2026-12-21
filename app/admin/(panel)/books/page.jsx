import { requireAdmin } from '@/lib/admin';
import { getCatalogue, getDrafts } from '@/lib/catalogue';
import { nameOf } from '@/lib/data';
import { AdminHead, Rows, Saved } from '@/components/admin-ui';
import { ActionForm } from '@/components/admin-forms';
import { findCovers } from '../../actions';

export const metadata = { title: 'Books' };

export default async function Books({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = String(sp.q || '').trim();
  const [{ books, genres, languages }, drafts] = await Promise.all([getCatalogue(), getDrafts()]);
  const match = (b) => `${b.title} ${b.author} ${b.isbn}`.toLowerCase().includes(q.toLowerCase());
  const shown = books.filter(match).reverse();
  const draftsShown = drafts.filter(match);
  return (<>
    <AdminHead title="Books" add={['/admin/books/new', 'Add a book']} more={['/admin/books/import', 'Import ISBNs']} />
    <Saved sp={sp} />
    <form className="row" role="search">
      <label htmlFor="aq" className="sr">Search books</label>
      <input id="aq" name="q" type="search" className="input" defaultValue={q} placeholder="Title, author or ISBN" />
      <button className="btn btn-line btn-sm">Search</button>
    </form>
    {draftsShown.length > 0 && (<section className="stack" style={{ gap: 8 }}>
      <h2 style={{ fontSize: 24 }}>Drafts to finish ({draftsShown.length})</h2>
      <p className="muted" style={{ margin: 0 }}>Hidden from the site until you add the genre, moods and summary.</p>
      <Rows rows={draftsShown.map((d) => [d.isbn, `/admin/books/new?draft=${d.isbn}`, d.title || `ISBN ${d.isbn}`, d.found ? `${d.author || 'Author unknown'} · ISBN ${d.isbn}` : `Not found: type the details yourself · ISBN ${d.isbn}`, null])} />
    </section>)}
    {books.some((b) => !b.cover) && (<section className="stack" style={{ gap: 8 }}>
      <p className="muted" style={{ margin: 0 }}>Books without a cover: {books.filter((b) => !b.cover).length}. Covers are taken from Open Library only when its record has the same title and author.</p>
      <ActionForm action={findCovers} label="Find missing covers" busy="Finding covers… (about a minute)" small />
    </section>)}
    <p className="muted" style={{ margin: 0 }}>{shown.length} of {books.length} books, newest first</p>
    <Rows rows={shown.map((b) => [b.slug, `/admin/books/${b.slug}`, b.title, `${b.author} · ${nameOf(genres, b.genre)} · ${nameOf(languages, b.language)}`, `/book/${b.slug}`])} />
  </>);
}
