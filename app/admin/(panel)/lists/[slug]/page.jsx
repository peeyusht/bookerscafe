import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin';
import { getCatalogue } from '@/lib/catalogue';
import { classes } from '@/lib/data';
import { ActionForm, BookRows } from '@/components/admin-forms';
import { AdminHead, DeleteBox } from '@/components/admin-ui';
import { deleteList, saveList } from '../../../actions';

export const metadata = { title: 'Edit list' };

// /admin/lists/new adds a list.
export default async function EditList({ params }) {
  await requireAdmin();
  const { slug } = await params;
  const { books, lists } = await getCatalogue();
  const list = slug === 'new' ? null : lists.find((l) => l.slug === slug);
  if (slug !== 'new' && !list) notFound();
  return (<>
    <AdminHead kicker="Reading list" title={list ? list.title : 'Add a list'} view={list && `/lists/${list.slug}`} />
    <ActionForm action={saveList} label={list ? 'Save changes' : 'Add list'}>
      {list && <input type="hidden" name="editing" value={list.slug} />}
      <label className="field">Title<input className="input" name="title" required maxLength={120} defaultValue={list?.title} /></label>
      <label className="field">Label above the title<input className="input" name="tag" required maxLength={40} defaultValue={list?.tag} placeholder="Such as Classics, or Class 10" /></label>
      <label className="field">Introduction<textarea className="input" name="intro" rows={2} required maxLength={300} defaultValue={list?.intro} /></label>
      <label className="field">For
        <select className="input" name="classLevel" defaultValue={list?.classLevel ?? ''}><option value="">Everyone</option>{classes.map((c) => <option key={c} value={c}>Class {c} students</option>)}</select>
      </label>
      <BookRows books={books.map((b) => ({ slug: b.slug, title: b.title, author: b.author }))} initial={list?.items} />
    </ActionForm>
    {list && <DeleteBox action={deleteList} id={list.slug} what="this list" />}
  </>);
}
