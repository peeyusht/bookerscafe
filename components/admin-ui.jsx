import Link from 'next/link';
import { ActionForm } from './admin-forms';
import { COVER_LABEL, COVER_TONE, coverStatus } from '@/lib/covers';
import { coverStyle } from '@/lib/data';

export function AdminHead({ title, kicker, add, more, view }) {
  return (
    <div className="adminhead">
      <div>{kicker && <p className="eyebrow">{kicker}</p>}<h1>{title}</h1></div>
      <div className="row" style={{ gap: 8 }}>
        {view && <Link href={view}>View on site ↗</Link>}
        {more && <Link href={more[0]} className="btn btn-line btn-sm">{more[1]}</Link>}
        {add && <Link href={add[0]} className="btn btn-primary btn-sm">{add[1]}</Link>}
      </div>
    </div>
  );
}

export function Saved({ sp }) {
  const msg = sp.saved ? 'Saved. The site is updated.' : sp.deleted ? 'Deleted.' : null;
  return msg && <p role="status" className="savedmsg">{msg}</p>;
}

// rows: [key, edit link, title, small print, public link or null]
export function Rows({ rows }) {
  return (
    <div className="card">{rows.map(([key, href, title, small, view]) => (
      <div key={key} className="row between adminrow">
        <div style={{ flex: '1 1 320px' }}><Link href={href} style={{ fontWeight: 700 }}>{title}</Link><br /><span className="muted small">{small}</span></div>
        {view && <Link href={view} className="small">View on site</Link>}
      </div>))}
    </div>
  );
}

// A small cover: the picture, or the coloured block the site shows without one.
export function Thumb({ book, width = 40 }) {
  const style = { width, height: Math.round(width * 1.5) };
  if (book.cover) return <img src={book.cover} alt="" className="thumb" style={style} loading="lazy" />;
  return <span className="thumb block" style={{ ...style, ...coverStyle(book.slug ? book : { slug: book.isbn ?? book.title ?? 'x' }) }}>{book.title}</span>;
}

export function CoverTag({ book }) {
  const s = coverStatus(book);
  return <span className={`tag ${COVER_TONE[s]}`}>{s === 'flagged' ? book.coverCheck.note || COVER_LABEL.flagged : COVER_LABEL[s]}</span>;
}

// Opens first, so nothing is deleted with a single click.
export function DeleteBox({ action, id, what, compact = false }) {
  return (
    <details className={compact ? 'deletebox compact' : 'card deletebox'}>
      <summary>Delete {what}</summary>
      <ActionForm action={action} label={`Delete ${what}`} busy="Deleting…" small>
        <input type="hidden" name="id" value={id} />
        <p className="muted small" style={{ margin: 0 }}>This can’t be undone.</p>
      </ActionForm>
    </details>
  );
}
