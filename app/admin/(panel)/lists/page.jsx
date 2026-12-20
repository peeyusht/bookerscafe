import { requireAdmin } from '@/lib/admin';
import { getCatalogue } from '@/lib/catalogue';
import { AdminHead, Rows, Saved } from '@/components/admin-ui';

export const metadata = { title: 'Lists' };

export default async function Lists({ searchParams }) {
  await requireAdmin();
  const { lists } = await getCatalogue();
  return (<>
    <AdminHead title="Lists" add={['/admin/lists/new', 'Add a list']} />
    <Saved sp={await searchParams} />
    <Rows rows={lists.map((l) => [l.slug, `/admin/lists/${l.slug}`, l.title, `${l.tag} · ${l.items.length} ${l.items.length === 1 ? 'book' : 'books'}`, `/lists/${l.slug}`])} />
  </>);
}
