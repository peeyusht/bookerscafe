import Link from 'next/link';
import { ActionForm } from './admin-forms';

export function AdminHead({ title, add, more, view }) {
  return (
    <div className="row between" style={{ alignItems: 'center' }}>
      <h1 style={{ fontSize: 38 }}>{title}</h1>
      {(add || more) && <div className="row" style={{ gap: 8 }}>
        {more && <Link href={more[0]} className="btn btn-line btn-sm">{more[1]}</Link>}
        {add && <Link href={add[0]} className="btn btn-primary btn-sm">{add[1]}</Link>}
      </div>}
      {view && <Link href={view}>View on site</Link>}
    </div>
  );
}

export function Saved({ sp }) {
  const msg = sp.saved ? 'Saved.' : sp.deleted ? 'Deleted.' : null;
  return msg && <p role="status" className="notice" style={{ margin: 0 }}>{msg}</p>;
}

// rows: [key, edit link, title, small print, public link or null]
export function Rows({ rows }) {
  return (
    <div>{rows.map(([key, href, title, small, view]) => (
      <div key={key} className="row between" style={{ alignItems: 'center', borderTop: '1px solid var(--line)', padding: '14px 0' }}>
        <div style={{ flex: '1 1 320px' }}><Link href={href} style={{ fontWeight: 600 }}>{title}</Link><br /><span className="muted" style={{ fontSize: 14 }}>{small}</span></div>
        {view && <Link href={view} style={{ fontSize: 14 }}>View on site</Link>}
      </div>))}
    </div>
  );
}

// Opens first, so nothing is deleted with a single click.
export function DeleteBox({ action, id, what }) {
  return (
    <details>
      <summary style={{ cursor: 'pointer' }}>Delete</summary>
      <div style={{ paddingTop: 12 }}>
        <ActionForm action={action} label={`Delete ${what}`} busy="Deleting…" small>
          <input type="hidden" name="id" value={id} />
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>This can’t be undone.</p>
        </ActionForm>
      </div>
    </details>
  );
}
