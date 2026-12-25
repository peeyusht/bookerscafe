import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { getDrafts } from '@/lib/catalogue';
import { RUN_DAYS, addedThisWeek, nextRun } from '@/lib/engine-core';
import { engineReady, getEngineSettings, getRuns, getWishlist } from '@/lib/engine';
import { aiReady } from '@/lib/suggest';
import { AdminHead } from '@/components/admin-ui';
import { ActionForm } from '@/components/admin-forms';
import { addWishes, removeWish, runEngineNow, saveEngine, undoEngineRun } from '../../actions';

export const metadata = { title: 'Book engine' };
export const maxDuration = 300; // "Run now" looks up, checks and publishes several books

const when = (d) => new Date(d).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default async function Engine() {
  await requireAdmin();
  if (!engineReady()) return (<><AdminHead kicker="Catalogue" title="Book engine" /><p className="card">The engine needs the database. Set MONGODB_URI in Vercel.</p></>);
  const now = new Date();
  const [settings, runs, wish, drafts] = await Promise.all([getEngineSettings(), getRuns(12), getWishlist(), getDrafts()]);
  const week = addedThisWeek(runs, now);
  const waiting = drafts.filter((d) => d.engine?.reason);
  const next = nextRun(now);
  return (<>
    <AdminHead kicker="Catalogue" title="Book engine" more={['/admin/books', 'All books and drafts']} />

    <div className="statgrid">
      <div className="card stat blue"><p className="eyebrow muted">Added this week</p><p className="statnum">{week}<span className="muted small"> of {settings.perWeek}</span></p><p className="muted small" style={{ margin: 0 }}>Week starts Monday</p></div>
      <div className="card stat orange"><p className="eyebrow muted">Waiting for you</p><p className="statnum">{waiting.length}</p><p className="muted small" style={{ margin: 0 }}>Books that failed a check</p></div>
      <div className="card stat green"><p className="eyebrow muted">Wishlist</p><p className="statnum">{wish.length}</p><p className="muted small" style={{ margin: 0 }}>Titles still to add</p></div>
      <div className="card stat navy"><p className="eyebrow muted">Next run</p><p className="statnum small-stat">{settings.perWeek && next ? when(next) : 'Paused'}</p><p className="muted small" style={{ margin: 0 }}>Every {RUN_DAYS.map((d) => DAYS[d]).join(' and ')}, 8 am</p></div>
    </div>

    <div className="dashcols">
      <section className="card">
        <h2>How it works</h2>
        <ol className="enginesteps">
          <li><strong>Ideas.</strong> Titles from your wishlist first, then Claude’s ideas: on Mondays the theme of the week, on Thursdays the languages and genres the site has least of.</li>
          <li><strong>No duplicates.</strong> Each book is compared with the site and the drafts by ISBN, by title and author, by Open Library’s record for the book (the same for every edition), and by Claude, who knows translated titles. Books you deleted are never added again.</li>
          <li><strong>Checked.</strong> It must be found in Open Library or Google Books, Claude fills in the genre, moods and summary, and Claude looks at the cover. A wrong cover is swapped for another edition’s.</li>
          <li><strong>Published</strong> when every check passes{settings.autoPublish ? '' : ' (now off: books wait in drafts)'}. Anything else waits in drafts with the reason. Every run can be undone below.</li>
        </ol>
        {aiReady() ? (
          <ActionForm action={runEngineNow} label="Run now (up to 5 books)" busy="The engine is working… (up to 4 minutes)" small><span /></ActionForm>
        ) : <p className="tag warn">Set ANTHROPIC_API_KEY in Vercel: the engine needs Claude to check books.</p>}
      </section>

      <section className="card">
        <h2>Settings</h2>
        <ActionForm action={saveEngine} label="Save settings" small>
          <label className="field">Books a week (0 pauses the engine)
            <input className="input" type="number" name="perWeek" min={0} max={30} defaultValue={settings.perWeek} style={{ maxWidth: 120 }} />
          </label>
          <label className="row" style={{ gap: 8, alignItems: 'center' }}>
            <input type="checkbox" name="autoPublish" defaultChecked={settings.autoPublish} />
            Publish books that pass every check
          </label>
          <p className="muted small" style={{ margin: 0 }}>Each scheduled run adds up to half the week’s books. “Run now” adds up to 5 more.</p>
        </ActionForm>
      </section>
    </div>

    {waiting.length > 0 && (
      <section className="card accent">
        <h2>Waiting for you ({waiting.length})</h2>
        <div>{waiting.map((d) => (
          <div key={d.isbn} className="todo">
            <span className="dot warn" aria-hidden="true" />
            <div style={{ flex: 1, minWidth: 0 }}><strong>{d.title}</strong> <span className="muted small">{d.author}</span><br /><span className="small">{d.engine.reason}</span></div>
            <Link href={`/admin/books/new?draft=${d.isbn}`} className="btn btn-line btn-sm">Open</Link>
          </div>))}
        </div>
      </section>
    )}

    <section className="card">
      <h2>Wishlist</h2>
      <p className="muted" style={{ margin: 0 }}>Paste any number of books, one a line, as “Title — Author”. Add a language after a second dash to look for that edition, such as “Godaan — Premchand — Hindi”. The engine adds a few at each run.</p>
      <ActionForm action={addWishes} label="Add to the wishlist" busy="Adding…" wide clear>
        <label className="sr" htmlFor="wishtitles">Books to add</label>
        <textarea id="wishtitles" name="titles" className="input" rows={6} placeholder={'Nectar in a Sieve — Kamala Markandaya\nAranyak — Bibhutibhushan Bandyopadhyay'} />
      </ActionForm>
      {wish.length > 0 && (
        <div className="wishlist">{wish.map((w, i) => (
          <div key={w.id} className="wishrow">
            <span className="muted small">{i + 1}.</span>
            <span style={{ flex: 1 }}>{w.title} <span className="muted small">· {w.author}{w.language ? ` · ${w.language}` : ''}{w.tries ? ` · tried ${w.tries}×` : ''}</span></span>
            <form action={removeWish}><input type="hidden" name="id" value={w.id} /><button className="linkbtn small">Remove</button></form>
          </div>))}
        </div>
      )}
    </section>

    <section className="card">
      <h2>Runs</h2>
      {!runs.length && <p className="muted" style={{ margin: 0 }}>No runs yet.</p>}
      {runs.map((r) => (
        <div key={r.id} className="enginerun">
          <div className="row between" style={{ alignItems: 'baseline' }}>
            <strong>{when(r.at)} · {r.trigger === 'manual' ? 'Run now' : 'Scheduled'}</strong>
            <span className="row" style={{ gap: 6 }}>
              {r.published.length > 0 && <span className="tag ok">{r.published.length} published</span>}
              {r.review.length > 0 && <span className="tag warn">{r.review.length} to check</span>}
              {r.duplicates.length > 0 && <span className="tag plain">{r.duplicates.length} duplicates skipped</span>}
              {r.undone && <span className="tag bad">Undone</span>}
            </span>
          </div>
          {r.note && <p className="muted small" style={{ margin: 0 }}>{r.note}</p>}
          {r.theme && <p className="muted small" style={{ margin: 0 }}>Claude’s ideas: “{r.theme}”</p>}
          {r.published.length > 0 && <p className="small" style={{ margin: 0 }}>{r.published.map((b, i) => <span key={b.slug}>{i > 0 && '; '}{r.undone ? b.title : <Link href={`/book/${b.slug}`}>{b.title}</Link>}</span>)}</p>}
          {(r.review.length + r.duplicates.length + r.notFound.length + r.failed.length) > 0 && (
            <details className="small"><summary>Everything else it looked at</summary>
              <ul style={{ margin: '6px 0 0' }}>
                {r.review.map((b, i) => <li key={`r${i}`}>{b.title}: {b.reason}</li>)}
                {r.duplicates.map((b, i) => <li key={`d${i}`}>{b.title}: already on the site{b.of && b.of !== b.title ? ` as ${b.of}` : ''}</li>)}
                {r.notFound.map((b, i) => <li key={`n${i}`}>{b.title}: not found in the book databases</li>)}
                {r.failed.map((b, i) => <li key={`f${i}`}>{b.title}: could not be checked, tried again next time</li>)}
              </ul>
            </details>
          )}
          {r.published.length > 0 && !r.undone && (
            <details className="deletebox compact"><summary>Undo this run</summary>
              <ActionForm action={undoEngineRun} label={`Take these ${r.published.length} books off the site`} busy="Undoing…" small>
                <input type="hidden" name="id" value={r.id} />
                <p className="muted small" style={{ margin: 0 }}>Books in a list or a newsletter issue stay. The engine won’t add the others again.</p>
              </ActionForm>
            </details>
          )}
        </div>))}
    </section>
  </>);
}
