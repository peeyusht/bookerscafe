import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { getCatalogue } from '@/lib/catalogue';
import { authorsOf } from '@/lib/data';
import { ActionForm } from '@/components/admin-forms';
import { AdminHead, DeleteBox } from '@/components/admin-ui';
import { deleteBook, saveBook } from '../../../actions';

export const metadata = { title: 'Edit book' };

const Choice = ({ label, name, value, items }) => (
  <label className="field" style={{ flex: '1 1 220px' }}>{label}
    <select className="input" name={name} required defaultValue={value ?? ''}><option value="">Choose one</option>{items.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</select>
  </label>
);

// /admin/books/new adds a book.
export default async function EditBook({ params }) {
  await requireAdmin();
  const { slug } = await params;
  const { books, genres, moods, languages } = await getCatalogue();
  const book = slug === 'new' ? null : books.find((b) => b.slug === slug);
  if (slug !== 'new' && !book) notFound();
  return (<>
    <AdminHead title={book ? book.title : 'Add a book'} view={book && `/book/${book.slug}`} />
    <ActionForm action={saveBook} label={book ? 'Save changes' : 'Add book'}>
      {book && <input type="hidden" name="editing" value={book.slug} />}
      <label className="field">Title<input className="input" name="title" required maxLength={200} defaultValue={book?.title} /></label>
      <label className="field">Author, in English letters<input className="input" name="author" required maxLength={120} defaultValue={book?.author} list="authors" autoComplete="off" /></label>
      <datalist id="authors">{authorsOf(books).map((a) => <option key={a.slug} value={a.name} />)}</datalist>
      <label className="field">ISBN, from the back cover<input className="input" name="isbn" required maxLength={30} defaultValue={book?.isbn} /></label>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <Choice label="Genre" name="genre" value={book?.genre} items={genres} />
        <Choice label="Language" name="language" value={book?.language} items={languages} />
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontSize: 15, fontWeight: 500, marginBottom: 8 }}>Moods</legend>
        <div className="row" style={{ gap: 16 }}>{moods.map((m) => <label key={m.slug} style={{ display: 'flex', gap: 6 }}><input type="checkbox" name="moods" value={m.slug} defaultChecked={book?.moods.includes(m.slug)} />{m.name}</label>)}</div>
      </fieldset>
      <label className="field">Summary, in your own words<textarea className="input" name="summary" rows={4} required maxLength={600} defaultValue={book?.summary} /></label>
      {book ? <p className="muted" style={{ margin: 0, fontSize: 14 }}>Page address: /book/{book.slug}. It stays the same, so links keep working.</p>
        : <label className="field">Page address (only needed if the title has no English letters)<input className="input" name="slug" maxLength={100} placeholder="godaan" /></label>}
    </ActionForm>
    {book && <DeleteBox action={deleteBook} id={book.slug} what="this book" />}
  </>);
}
