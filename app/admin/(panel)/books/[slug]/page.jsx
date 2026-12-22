import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { getCatalogue, getDraft } from '@/lib/catalogue';
import { authorsOf } from '@/lib/data';
import { ActionForm, CoverField, IsbnField } from '@/components/admin-forms';
import { AdminHead, DeleteBox } from '@/components/admin-ui';
import { deleteBook, deleteDraft, lookupBook, otherCovers, saveBook, uploadCover } from '../../../actions';

export const metadata = { title: 'Edit book' };

const Choice = ({ label, name, value, items }) => (
  <label className="field">{label}
    <select className="input" name={name} required defaultValue={value ?? ''}><option value="">Choose one</option>{items.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}</select>
  </label>
);

// /admin/books/new adds a book; /admin/books/new?draft=<isbn> finishes an imported draft.
export default async function EditBook({ params, searchParams }) {
  await requireAdmin();
  const { slug } = await params;
  const { draft: draftIsbn } = await searchParams;
  const { books, lists, genres, moods, languages } = await getCatalogue();
  const book = slug === 'new' ? null : books.find((b) => b.slug === slug);
  if (slug !== 'new' && !book) notFound();
  const draft = !book && draftIsbn ? await getDraft(String(draftIsbn)) : null;
  if (draftIsbn && !book && !draft) notFound();
  // Starting values: the book being edited, or what the draft found.
  const v = book ?? (draft && { title: draft.title, author: draft.author, isbn: draft.isbn, language: draft.language, genre: draft.genre, moods: draft.moods ?? [], summary: draft.summary, cover: draft.cover, coverCheck: draft.coverCheck });
  const check = v?.cover && v.coverCheck?.cover === v.cover ? v.coverCheck : null;
  const inLists = book ? lists.filter((l) => l.items.some(([s]) => s === book.slug)) : [];
  return (<>
    <nav aria-label="Breadcrumb" className="muted small"><Link href="/admin">Admin</Link> / <Link href="/admin/books">Books</Link> / <span>{book ? book.title : draft ? 'Draft' : 'New book'}</span></nav>
    <AdminHead kicker={book ? 'Editing' : draft ? 'Finish a draft' : 'New book'} title={book ? book.title : draft ? (draft.title || `ISBN ${draft.isbn}`) : 'Add a book'} view={book && `/book/${book.slug}`} />
    {draft && <p className="notice" style={{ margin: 0 }}>{draft.found ? `Found in ${draft.source}${[draft.publisher, draft.year].filter(Boolean).length ? ` (${[draft.publisher, draft.year].filter(Boolean).join(', ')})` : ''}. Please check the details match your copy.${draft.ai ? ' The genre, moods and summary are AI suggestions: please read and edit them before saving.' : ''}` : 'This ISBN was not found, so please type the details.'}{draft.found && !draft.language && draft.languageCode ? ` Its language (code “${draft.languageCode}”) is not in Categories yet.` : ''}</p>}
    <ActionForm action={saveBook} label={book ? 'Save changes' : draft ? 'Publish this book' : 'Add book'} wide>
      {book && <input type="hidden" name="editing" value={book.slug} />}
      {draft && <input type="hidden" name="draft" value={draft.isbn} />}
      <div className="editgrid">
        <div className="stack">
          <section className="card">
            <h2>The book</h2>
            <IsbnField lookup={lookupBook} defaultValue={v?.isbn} editing={book?.slug} />
            <label className="field">Title<input className="input" name="title" required maxLength={200} defaultValue={v?.title} /></label>
            <label className="field">Author, in English letters<input className="input" name="author" required maxLength={120} defaultValue={v?.author} list="authors" autoComplete="off" /></label>
            <datalist id="authors">{authorsOf(books).map((a) => <option key={a.slug} value={a.name} />)}</datalist>
            <div className="twocol">
              <Choice label="Kind of book" name="genre" value={v?.genre} items={genres} />
              <Choice label="Language" name="language" value={v?.language} items={languages} />
            </div>
            {book ? <p className="muted small" style={{ margin: 0 }}>Page address: /book/{book.slug}. It stays the same, so links keep working.</p>
              : <label className="field">Page address (only needed if the title has no English letters)<input className="input" name="slug" maxLength={100} placeholder="godaan" /></label>}
          </section>
          <section className="card">
            <h2>For readers</h2>
            <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
              <legend style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Moods</legend>
              <div className="row" style={{ gap: 8 }}>{moods.map((m) => <label key={m.slug} className="moodchip"><input type="checkbox" name="moods" value={m.slug} defaultChecked={v?.moods.includes(m.slug)} />{m.name}</label>)}</div>
            </fieldset>
            <label className="field">Summary, in your own words<textarea className="input" name="summary" rows={4} required maxLength={600} defaultValue={v?.summary} /><span className="muted small" style={{ fontWeight: 400 }}>This is the blurb on every book card. Keep it to one or two short sentences.</span></label>
          </section>
        </div>
        <aside className="stack editaside">
          <div className="card"><CoverField upload={uploadCover} findOthers={otherCovers} defaultValue={v?.cover} check={check} title={v?.title} /></div>
          {book && <div className="card small">
            <strong>On the site</strong>
            <span className="muted">Address: /book/{book.slug}</span>
            <span className="muted">{inLists.length ? `In ${inLists.length === 1 ? 'the list' : 'the lists'}: ${inLists.map((l) => l.title).join(', ')}` : 'Not in any list yet'}</span>
            <span className="muted">Buy links search Amazon.in and Flipkart by title and author.</span>
          </div>}
        </aside>
      </div>
    </ActionForm>
    {book && <DeleteBox action={deleteBook} id={book.slug} what="this book" />}
    {draft && <DeleteBox action={deleteDraft} id={draft.isbn} what="this draft" />}
  </>);
}
