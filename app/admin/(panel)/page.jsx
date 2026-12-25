import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { getCatalogue, getDrafts, getIssues } from '@/lib/catalogue';
import { coverStatus } from '@/lib/covers';
import { addedSince, dayStart, fastStart, nextRun, weekStart } from '@/lib/engine-core';
import { getEngineSettings, getRunsSince } from '@/lib/engine';
import { issueDate, nextIssue } from '@/lib/newsletter';
import { countConfirmed } from '@/lib/subscribers';
import { Thumb } from '@/components/admin-ui';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default async function Admin() {
  await requireAdmin();
  const [{ books, lists }, issues, next, readers, drafts, engine, runs] = await Promise.all([getCatalogue(), getIssues(), nextIssue(), countConfirmed(), getDrafts(), getEngineSettings(), getRunsSince(weekStart(new Date()))]);
  const count = (items, s) => items.filter((b) => coverStatus(b) === s).length;
  const flagged = count(books, 'flagged') + count(drafts, 'flagged');
  const unchecked = count(books, 'unchecked') + count(drafts, 'unchecked');
  const noCover = count(books, 'none');
  const shortLists = lists.filter((l) => l.items.length < 5).length;
  const stats = [
    ['Books on the site', books.length, `${plural(new Set(books.map((b) => b.language)).size, 'language')}`, '/admin/books/new', 'Add a book', 'blue'],
    ['Drafts to check', drafts.length, drafts.length ? 'Hidden until you publish them' : 'Nothing waiting', '/admin/books', 'Review drafts', 'orange'],
    ['Lists', lists.length, shortLists ? `${plural(shortLists, 'list')} under 5 books` : 'All have 5 books or more', '/admin/lists/new', 'Add a list', 'green'],
    ['Newsletter readers', readers, `${plural(issues.length, 'issue')} written`, '/admin/issues/new', 'Write an issue', 'navy'],
  ];
  const todo = [
    flagged > 0 && ['bad', plural(flagged, 'cover') + ' flagged', 'Claude thinks these are not clean front covers.', '/admin/books?show=flagged', 'Fix covers'],
    unchecked > 0 && ['plain', plural(unchecked, 'cover') + ' not checked', 'Ask Claude to look at them before readers do.', '/admin/books?show=unchecked', 'Check them'],
    drafts.length > 0 && ['warn', plural(drafts.length, 'draft'), 'Claude wrote the genre, moods and summary: read each one, then publish.', '/admin/books', 'Review'],
    noCover > 0 && ['warn', plural(noCover, 'book') + ' without a cover', 'They show a coloured block with the title.', '/admin/books?show=none', 'Add covers'],
    ['ok', next ? `Newsletter issue ${next.number}` : 'Newsletter', next ? `Ready for ${issueDate(next)}.` : 'No issue is ready for this Friday.', '/admin/issues', next ? 'Open it' : 'Write one'],
  ].filter(Boolean);
  const newest = books.slice(-5).reverse();
  const now = new Date();
  const fast = fastStart(engine, books.length);
  const run = nextRun(now, fast);
  return (<>
    <div className="adminhead">
      <div>
        <p className="eyebrow">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}</p>
        <h1>{todo.length > 1 ? 'Here’s what needs you.' : 'All caught up.'}</h1>
      </div>
      <div className="row" style={{ gap: 8 }}>
        <Link href="/admin/books/import" className="btn btn-line btn-sm">Import books</Link>
        <Link href="/admin/books/new" className="btn btn-primary btn-sm">Add a book</Link>
      </div>
    </div>
    <div className="statgrid">{stats.map(([name, n, note, href, label, tone]) => (
      <div key={name} className={`card stat ${tone}`}>
        <p className="eyebrow muted">{name}</p>
        <p className="statnum">{n}</p>
        <p className="muted small" style={{ margin: 0 }}>{note}</p>
        <div><Link href={href} className="btn btn-line btn-sm">{label}</Link></div>
      </div>))}
    </div>
    <div className="dashcols">
      <section className="card">
        <h2>To do</h2>
        <div>{todo.map(([tone, title, note, href, label]) => (
          <div key={title} className="todo">
            <span className={`dot ${tone}`} aria-hidden="true" />
            <div style={{ flex: 1 }}><strong>{title}</strong><br /><span className="muted small">{note}</span></div>
            <Link href={href} className="btn btn-primary btn-sm">{label}</Link>
          </div>))}
        </div>
      </section>
      <section className="card">
        <h2>Newest books</h2>
        <div>{newest.map((b) => (
          <div key={b.slug} className="todo">
            <Thumb book={b} width={32} />
            <div style={{ flex: 1, minWidth: 0 }} className="small"><Link href={`/admin/books/${b.slug}`} style={{ fontWeight: 700 }}>{b.title}</Link><br /><span className="muted">{b.author}</span></div>
          </div>))}
        </div>
      </section>
    </div>
    <section className="card dark topupband">
      <div style={{ flex: '1 1 420px' }}>
        <p className="eyebrow">Book engine</p>
        <h2>{fast ? `${addedSince(runs, dayStart(now))} of ${engine.perDay} books added today · ${books.length} of ${engine.goal} on the site` : engine.perWeek ? `${addedSince(runs, weekStart(now))} of ${engine.perWeek} books added this week` : 'The engine is paused'}</h2>
        <p style={{ margin: '6px 0 0' }}>{(fast || engine.perWeek) && run ? `Next run ${run.toLocaleString('en-IN', { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}. ` : ''}It takes books from your wishlist and Claude’s ideas, checks each one for duplicates, details and cover, and {engine.autoPublish ? 'publishes the ones that pass' : 'leaves them in drafts for you'}.</p>
      </div>
      <Link href="/admin/engine" className="btn btn-accent">Open the engine</Link>
    </section>
  </>);
}
