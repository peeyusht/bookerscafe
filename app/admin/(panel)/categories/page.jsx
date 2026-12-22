import { requireAdmin } from '@/lib/admin';
import { getCatalogue } from '@/lib/catalogue';
import { inTag } from '@/lib/data';
import { ActionForm } from '@/components/admin-forms';
import { AdminHead, DeleteBox, Saved } from '@/components/admin-ui';
import { addCategory, deleteCategory } from '../../actions';

export const metadata = { title: 'Categories' };

const ABOUT = {
  genre: 'Each book has one kind. The home page has a shelf for each kind with 3 books or more.',
  mood: 'A book has one to three moods. Readers browse by mood from the home page.',
  language: 'The language the edition is written in. Names are shown in their own script.',
};

export default async function Categories({ searchParams }) {
  await requireAdmin();
  const { books, genres, moods, languages } = await getCatalogue();
  const groups = [['genre', 'Kinds of book', genres], ['mood', 'Moods', moods], ['language', 'Languages', languages]];
  return (<>
    <AdminHead kicker="How books are sorted" title="Categories" />
    <Saved sp={await searchParams} />
    <div className="catgrid">{groups.map(([kind, title, items]) => (
      <section key={kind} className="card">
        <div><h2>{title}</h2><p className="muted small" style={{ margin: '4px 0 0' }}>{ABOUT[kind]}</p></div>
        <div>{items.map((o) => {
          const n = books.filter((b) => inTag(b, kind, o.slug)).length;
          return (
            <div key={o.slug} className="catrow">
              <span style={{ flex: 1 }}><strong>{o.name}</strong>{kind === 'language' && <span className="muted small"> · {o.slug}</span>}</span>
              <span className={`tag ${n ? 'plain' : 'warn'}`}>{n} {n === 1 ? 'book' : 'books'}</span>
              {n === 0 && <DeleteBox action={deleteCategory} id={`${kind}:${o.slug}`} what={o.name} compact />}
            </div>
          );
        })}</div>
        {/* The key clears the fields after one is added. */}
        <ActionForm key={items.length} action={addCategory} label="Add" busy="Adding…" small>
          <input type="hidden" name="kind" value={kind} />
          <label className="field">New {kind === 'genre' ? 'kind of book' : kind}<input className="input" name="name" required maxLength={40} /></label>
          {kind === 'language' && <>
            <label className="field">Its name in English<input className="input" name="slug" required maxLength={40} placeholder="gujarati" /></label>
            <label className="field">Language code<input className="input" name="code" required maxLength={3} placeholder="gu" /></label>
          </>}
        </ActionForm>
      </section>))}
    </div>
    <p className="muted small" style={{ margin: 0 }}>A category can be deleted only when no book uses it.</p>
  </>);
}
