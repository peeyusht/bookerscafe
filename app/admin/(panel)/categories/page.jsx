import { requireAdmin } from '@/lib/admin';
import { getCatalogue } from '@/lib/catalogue';
import { inTag } from '@/lib/data';
import { ActionForm } from '@/components/admin-forms';
import { AdminHead, DeleteBox, Saved } from '@/components/admin-ui';
import { addCategory, deleteCategory } from '../../actions';

export const metadata = { title: 'Categories' };

export default async function Categories({ searchParams }) {
  await requireAdmin();
  const { books, genres, moods, languages } = await getCatalogue();
  const groups = [['genre', 'Genres', genres], ['mood', 'Moods', moods], ['language', 'Languages', languages]];
  return (<>
    <AdminHead title="Categories" />
    <Saved sp={await searchParams} />
    <div className="grid">{groups.map(([kind, title, items]) => (
      <section key={kind} className="card">
        <h2 style={{ fontSize: 24 }}>{title}</h2>
        {items.map((o) => {
          const n = books.filter((b) => inTag(b, kind, o.slug)).length;
          return (
            <div key={o.slug} className="row between" style={{ alignItems: 'flex-start' }}>
              <span>{o.name} <span className="muted" style={{ fontSize: 14 }}>{n} {n === 1 ? 'book' : 'books'}</span></span>
              {n === 0 && <DeleteBox action={deleteCategory} id={`${kind}:${o.slug}`} what={o.name} />}
            </div>
          );
        })}
        {/* The key clears the fields after one is added. */}
        <ActionForm key={items.length} action={addCategory} label="Add" busy="Adding…" small>
          <input type="hidden" name="kind" value={kind} />
          <label className="field">New {kind}<input className="input" name="name" required maxLength={40} /></label>
          {kind === 'language' && <>
            <label className="field">Its name in English<input className="input" name="slug" required maxLength={40} placeholder="gujarati" /></label>
            <label className="field">Language code<input className="input" name="code" required maxLength={3} placeholder="gu" /></label>
          </>}
        </ActionForm>
      </section>))}
    </div>
  </>);
}
