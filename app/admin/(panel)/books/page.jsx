import { requireAdmin } from '@/lib/admin';
import { getCatalogue } from '@/lib/catalogue';
import { nameOf } from '@/lib/data';
import { AdminHead, Rows, Saved } from '@/components/admin-ui';

export const metadata = { title: 'Books' };

export default async function Books({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = String(sp.q || '').trim();
  const { books, genres, languages } = await getCatalogue();
  const shown = books.filter((b) => `${b.title} ${b.author} ${b.isbn}`.toLowerCase().includes(q.toLowerCase())).reverse();
  return (<>
    <AdminHead title="Books" add={['/admin/books/new', 'Add a book']} />
    <Saved sp={sp} />
    <form className="row" role="search">
      <label htmlFor="aq" className="sr">Search books</label>
      <input id="aq" name="q" type="search" className="input" defaultValue={q} placeholder="Title, author or ISBN" />
      <button className="btn btn-line btn-sm">Search</button>
    </form>
    <p className="muted" style={{ margin: 0 }}>{shown.length} of {books.length} books, newest first</p>
    <Rows rows={shown.map((b) => [b.slug, `/admin/books/${b.slug}`, b.title, `${b.author} · ${nameOf(genres, b.genre)} · ${nameOf(languages, b.language)}`, `/book/${b.slug}`])} />
  </>);
}
