import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { getCatalogue, getDrafts } from '@/lib/catalogue';
import { CHECK_BATCH, COVER_LABEL, coverStatus } from '@/lib/covers';
import { nameOf } from '@/lib/data';
import { isComplete } from '@/lib/import';
import { aiReady } from '@/lib/suggest';
import { AdminHead, CoverTag, Saved, Thumb } from '@/components/admin-ui';
import { ActionForm, TickAll } from '@/components/admin-forms';
import { checkCovers, findCovers, publishDrafts } from '../../actions';

export const metadata = { title: 'Books' };
export const maxDuration = 300; // publishing many drafts copies each cover; checking covers asks Claude about each

const SHOWS = ['flagged', 'unchecked', 'none'];

export default async function Books({ searchParams }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = String(sp.q || '').trim();
  const show = SHOWS.includes(sp.show) ? sp.show : '';
  const [cat, drafts] = await Promise.all([getCatalogue(), getDrafts()]);
  const { books, genres, moods, languages } = cat;
  const match = (b) => `${b.title} ${b.author} ${b.isbn}`.toLowerCase().includes(q.toLowerCase());
  const all = books.filter(match).reverse();
  const shown = show ? all.filter((b) => coverStatus(b) === show) : all;
  const draftsShown = drafts.filter(match);
  const count = (s) => all.filter((b) => coverStatus(b) === s).length;
  const toCheck = [...books, ...drafts].filter((b) => coverStatus(b) === 'unchecked').length;
  const link = (s) => `/admin/books?${new URLSearchParams({ ...(q && { q }), ...(s && { show: s }) })}`;
  return (<>
    <AdminHead kicker="Catalogue" title="Books" add={['/admin/books/new', 'Add a book']} more={['/admin/books/import', 'Import or suggest books']} />
    <Saved sp={sp} />

    {draftsShown.length > 0 && (<section className="card accent">
      <div>
        <h2>Drafts to check ({draftsShown.length})</h2>
        <p className="muted" style={{ margin: '4px 0 0' }}>Hidden from the site until published. Look at each cover and read each summary: Claude wrote the genre, moods and summary. Open a draft to change it, then tick the ones that are right and publish them together.</p>
      </div>
      <ActionForm action={publishDrafts} label="Publish ticked drafts" busy="Publishing… (copying covers)" wide>
        <div><TickAll /></div>
        <div>{draftsShown.map((d) => {
          const done = isComplete(d, cat);
          return (
            <div key={d.isbn} className="draftrow">
              <input type="checkbox" name="isbn" value={d.isbn} disabled={!done} aria-label={`Publish ${d.title || d.isbn}`} />
              <Thumb book={d} width={64} />
              <div style={{ flex: '1 1 auto', minWidth: 0 }} className="stack tight">
                <div className="row" style={{ gap: 10 }}>
                  <Link href={`/admin/books/new?draft=${d.isbn}`} className="draftname">{d.title || `ISBN ${d.isbn}`}</Link>
                  {d.found && <CoverTag book={d} />}
                  {!done && d.found && <span className="tag warn">Open it to finish</span>}
                  {d.engine?.reason && <span className="tag plain">Engine: {d.engine.reason}</span>}
                </div>
                <span className="muted small">{d.found ? `${d.author || 'Author unknown'} · ${d.genre ? nameOf(genres, d.genre) : 'no genre'} · ${d.language ? nameOf(languages, d.language) : 'language not in Categories'} · ${(d.moods ?? []).map((m) => nameOf(moods, m)).join(', ') || 'no moods'} · ISBN ${d.isbn}` : `Not found: type the details yourself · ISBN ${d.isbn}`}</span>
                {d.summary && <p style={{ margin: 0, fontSize: 15 }}>{d.summary}</p>}
                {d.reason && <p className="muted small" style={{ margin: 0 }}>Why: {d.reason}{d.theme ? ` (suggested for “${d.theme}”)` : ''}</p>}
              </div>
              <Link href={`/admin/books/new?draft=${d.isbn}`} className="btn btn-line btn-sm">Open</Link>
            </div>);
        })}</div>
      </ActionForm>
    </section>)}

    <section className="card">
      <div className="row between" style={{ alignItems: 'center' }}>
        <h2>On the site</h2>
        <form className="row" role="search" style={{ flex: '0 1 440px', flexWrap: 'nowrap' }}>
          <label htmlFor="aq" className="sr">Search books</label>
          {show && <input type="hidden" name="show" value={show} />}
          <input id="aq" name="q" type="search" className="input small-input" defaultValue={q} placeholder="Title, author or ISBN" />
          <button className="btn btn-line btn-sm">Search</button>
        </form>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <Link href={link('')} className="pill" aria-current={!show ? 'true' : undefined}>All {all.length}</Link>
        {SHOWS.map((s) => <Link key={s} href={link(s)} className="pill" aria-current={show === s ? 'true' : undefined}>{COVER_LABEL[s]} ({count(s)})</Link>)}
      </div>
      <div className="covertools">
        {aiReady() && <ActionForm action={checkCovers} label={!toCheck ? 'Every cover is checked' : toCheck > CHECK_BATCH ? `Check the next ${CHECK_BATCH} of ${toCheck} covers with Claude` : `Check ${toCheck} cover${toCheck === 1 ? '' : 's'} with Claude`} busy="Claude is looking at the covers… (up to 3 minutes)" small />}
        {count('none') > 0 && <ActionForm action={findCovers} label="Find missing covers" busy="Finding covers… (about a minute)" small />}
      </div>
      <div className="tablewrap">
        <table className="admintable">
          <thead><tr><th><span className="sr">Cover</span></th><th>Book</th><th>Kind of book</th><th>Language</th><th>Cover</th><th><span className="sr">Links</span></th></tr></thead>
          <tbody>{shown.map((b) => (
            <tr key={b.slug}>
              <td><Thumb book={b} width={36} /></td>
              <td><Link href={`/admin/books/${b.slug}`} style={{ fontWeight: 700 }}>{b.title}</Link><br /><span className="muted small">{b.author}</span></td>
              <td>{nameOf(genres, b.genre)}</td>
              <td>{nameOf(languages, b.language)}</td>
              <td><CoverTag book={b} /></td>
              <td className="small" style={{ textAlign: 'right', whiteSpace: 'nowrap' }}><Link href={`/admin/books/${b.slug}`}>Edit</Link> · <Link href={`/book/${b.slug}`}>View</Link></td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <p className="muted small" style={{ margin: 0 }}>{shown.length} of {books.length} books, newest first</p>
    </section>
  </>);
}
