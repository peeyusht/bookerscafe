import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { THEMES } from '@/lib/import';
import { aiReady } from '@/lib/suggest';
import { ActionForm, FilePicker } from '@/components/admin-forms';
import { AdminHead } from '@/components/admin-ui';
import { importIsbns, importTitles, suggestDrafts } from '../../../actions';

export const metadata = { title: 'Import books' };
export const maxDuration = 300; // a batch of lookups and AI suggestions can take a few minutes

export default async function ImportBooks() {
  await requireAdmin();
  return (<>
    <AdminHead kicker="Add many books at once" title="Import books" />
    <p className="lead" style={{ margin: 0, maxWidth: 760 }}>Three ways to add many books at once. Each book is looked up in Open Library and Google Books, Claude drafts its genre,
      moods and summary, and it is saved as a draft. Drafts stay off the site until you check and publish them.</p>

    <div className="importgrid">
    <section className="card">
      <div><p className="eyebrow">1</p><h2>Ask Claude for books</h2></div>
      {aiReady() ? (
        <ActionForm action={suggestDrafts} label="Suggest and add drafts" busy="Suggesting and looking up… this can take two minutes">
          <label className="field">What kind of books? Name a theme, a language, a class or a mood
            <input className="input" name="theme" required maxLength={300} placeholder="Marathi classics for Class 8" list="themes" />
          </label>
          <datalist id="themes">{THEMES.map((t) => <option key={t} value={t} />)}</datalist>
          <label className="field" style={{ maxWidth: 200 }}>How many (5 to 20)
            <input className="input" name="count" type="number" min={5} max={20} defaultValue={12} />
          </label>
          <p className="muted" style={{ margin: 0 }}>Every suggestion is checked in the book databases, and books that can’t be found are left out. Claude’s line on why to read it is kept on the draft.</p>
        </ActionForm>
      ) : <p className="muted" style={{ margin: 0 }}>Set ANTHROPIC_API_KEY in Vercel to use this.</p>}
    </section>

    <section className="card">
      <div><p className="eyebrow">2</p><h2>By title and author</h2></div>
      <ActionForm action={importTitles} label="Look up and add drafts" busy="Looking up… this can take a minute">
        <label className="field">One book per line: title, a dash, then the author. Add a language after another dash to look for that edition
          <textarea className="input" name="titles" rows={8} required placeholder={'Raag Darbari — Shrilal Shukla\nShyamchi Aai — Sane Guruji — Marathi\nThe Shadow Lines — Amitav Ghosh'} />
        </label>
        <p className="muted" style={{ margin: 0 }}>Up to 30 at a time. An Indian edition (ISBN starting 978-81 or 978-93) is chosen when there is one, as those are sold on Amazon.in and Flipkart.</p>
      </ActionForm>
    </section>

    <section className="card">
      <div><p className="eyebrow">3</p><h2>By ISBN</h2></div>
      <ActionForm action={importIsbns} label="Look up and add drafts" busy="Looking up… this can take a minute">
        <label className="field">ISBNs, one per line, up to 100 (a column copied from a spreadsheet works too)
          <textarea className="input" name="isbns" rows={8} required placeholder={'9780143031031\n978-81-291-1530-0'} style={{ fontFamily: 'monospace' }} />
        </label>
        <FilePicker target="isbns" />
      </ActionForm>
    </section>
    </div>

    <p className="muted" style={{ margin: 0 }}>The <Link href="/admin/engine">book engine</Link> also adds books by itself every Monday and Thursday, from its wishlist and Claude’s ideas.</p>
    <p style={{ margin: 0 }}><Link href="/admin/books">See drafts to publish</Link>. Check each draft’s cover there before publishing.</p>
  </>);
}
