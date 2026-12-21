import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { ActionForm, FilePicker } from '@/components/admin-forms';
import { AdminHead } from '@/components/admin-ui';
import { importIsbns } from '../../../actions';

export const metadata = { title: 'Import books' };

export default async function ImportBooks() {
  await requireAdmin();
  return (<>
    <AdminHead title="Import books" />
    <p className="lead" style={{ margin: 0 }}>Paste ISBNs, up to 100 at a time. Each one is looked up in Open Library and saved as a draft.
      Drafts stay off the site until you choose the genre and moods and write the summary.</p>
    <ActionForm action={importIsbns} label="Look up and add drafts" busy="Looking up… this can take a minute">
      <label className="field">ISBNs, one per line (a column copied from a spreadsheet works too)
        <textarea className="input" name="isbns" rows={10} required placeholder={'9780143031031\n978-81-291-1530-0'} style={{ fontFamily: 'monospace' }} />
      </label>
      <FilePicker target="isbns" />
    </ActionForm>
    <p style={{ margin: 0 }}><Link href="/admin/books">See drafts to finish</Link></p>
  </>);
}
