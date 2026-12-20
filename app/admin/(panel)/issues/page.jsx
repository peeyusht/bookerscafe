import { requireAdmin } from '@/lib/admin';
import { getIssues } from '@/lib/catalogue';
import { issueDate } from '@/lib/newsletter';
import { AdminHead, Rows, Saved } from '@/components/admin-ui';

export const metadata = { title: 'Newsletter' };

export default async function Issues({ searchParams }) {
  await requireAdmin();
  const issues = (await getIssues()).reverse();
  return (<>
    <AdminHead title="Newsletter" add={['/admin/issues/new', 'Write an issue']} />
    <Saved sp={await searchParams} />
    <p className="muted" style={{ margin: 0 }}>You get a preview by email on Thursday and Friday morning. Nothing goes to readers until you approve it, on or after its date.</p>
    <Rows rows={issues.map((i) => [i.number, `/admin/issues/${i.number}`, `${i.number}. ${i.title}`, issueDate(i), null])} />
  </>);
}
