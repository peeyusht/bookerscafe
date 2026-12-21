import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { getCatalogue, getDraft } from '@/lib/catalogue';
import { authorsOf } from '@/lib/data';
import { ActionForm, CoverField, IsbnField } from '@/components/admin-forms';
import { AdminHead, DeleteBox } from '@/components/admin-ui';
import { deleteBook, deleteDraft, lookupBook, saveBook, uploadCover } from '../../../actions';

export const metadata = { title: 'Edit book' };

const Choice = ({ label, name, value, items }) => (
  <label className="field" style={{ flex: '1 1 220px' }}>{label}
    <select className="input" name={name} required defaultValue={value ?? ''}><option value="">Choose one</option>{items.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</select>
  </label>
);

// /admin/books/new adds a book; /admin/books/new?draft=<isbn> finishes an imported draft.
export default async function EditBook({ params, searchParams }) {
  await requireAdmin();
  const { slug } = await params;
  const { draft: draftIsbn } = await searchParams;
  const { books, genres, moods, languages } = await getCatalogue();
  const book = slug === 'new' ? null : books.find((b) => b.slug === slug);
  if (slug !== 'new' && !book) notFound();
  const draft = !book && draftIsbn ? await getDraft(String(draftIsbn)) : null;
  if (draftIsbn && !book && !draft) notFound();
  // Starting values: the book being edited, or what the draft found.
  const v = book ?? (draft && { title: draft.title, author: draft.author, isbn: draft.isbn, language: draft.language, genre: draft.genre, moods: draft.moods ?? [], summary: draft.summary, cover: draft.cover });
  return (<>
    <AdminHead title={book ? book.title : draft ? 'Finish a draft' : 'Add a book'} view={book && `/book/${book.slug}`} />
    {draft && <p className="muted" style={{ margin: 0 }}>{draft.found ? `Found in ${draft.source}${[draft.publisher, draft.year].filter(Boolean).length ? ` (${[draft.publisher, draft.year].filter(Boolean).join(', ')})` : ''}. Please check the details match your copy.${draft.ai ? ' The genre, moods and summary are AI suggestions: please read and edit them before saving.' : ''}` : 'This ISBN was not found, so please type the details.'}{draft.found && !draft.language && draft.languageCode ? ` Its language (code “${draft.languageCode}”) is not in Categories yet.` : ''}</p>}
    <ActionForm action={saveBook} label={book ? 'Save changes' : 'Add book'}>
      {book && <input type="hidden" name="editing" value={book.slug} />}
      {draft && <input type="hidden" name="draft" value={draft.isbn} />}
      <IsbnField lookup={lookupBook} defaultValue={v?.isbn} editing={book?.slug} />
      <label className="field">Title<input className="input" name="title" required maxLength={200} defaultValue={v?.title} /></label>
      <label className="field">Author, in English letters<input className="input" name="author" required maxLength={120} defaultValue={v?.author} list="authors" autoComplete="off" /></label>
      <datalist id="authors">{authorsOf(books).map((a) => <option key={a.slug} value={a.name} />)}</datalist>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <Choice label="Genre" name="genre" value={v?.genre} items={genres} />
        <Choice label="Language" name="language" value={v?.language} items={languages} />
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontSize: 15, fontWeight: 500, marginBottom: 8 }}>Moods</legend>
        <div className="row" style={{ gap: 16 }}>{moods.map((m) => <label key={m.slug} style={{ display: 'flex', gap: 6 }}><input type="checkbox" name="moods" value={m.slug} defaultChecked={v?.moods.includes(m.slug)} />{m.name}</label>)}</div>
      </fieldset>
      <label className="field">Summary, in your own words<textarea className="input" name="summary" rows={4} required maxLength={600} defaultValue={v?.summary} /></label>
      <CoverField upload={uploadCover} defaultValue={v?.cover} />
      {book ? <p className="muted" style={{ margin: 0, fontSize: 14 }}>Page address: /book/{book.slug}. It stays the same, so links keep working.</p>
        : <label className="field">Page address (only needed if the title has no English letters)<input className="input" name="slug" maxLength={100} placeholder="godaan" /></label>}
    </ActionForm>
    {book && <DeleteBox action={deleteBook} id={book.slug} what="this book" />}
    {draft && <DeleteBox action={deleteDraft} id={draft.isbn} what="this draft" />}
  </>);
}
