'use client';
import { useState, useTransition } from 'react';

// Submits to a server action without clearing the fields, so a mistake never loses typing.
export function ActionForm({ action, label, busy = 'Saving…', small = false, children }) {
  const [msg, setMsg] = useState({});
  const [pending, start] = useTransition();
  function onSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setMsg({});
    start(async () => {
      try { setMsg((await action(f)) ?? {}); } catch (err) {
        if (String(err?.digest).startsWith('NEXT_')) throw err; // a redirect after saving
        setMsg({ error: 'Something went wrong. Your typing is still here; please try again.' });
      }
    });
  }
  return (
    <form onSubmit={onSubmit} className="stack" style={{ gap: small ? 8 : 18, maxWidth: 760 }}>
      {children}
      <div><button className={`btn ${small ? 'btn-line btn-sm' : 'btn-green'}`} disabled={pending}>{pending ? busy : label}</button></div>
      {msg.error && <p role="alert" style={{ color: '#9B1C1C', margin: 0 }}>{msg.error}</p>}
      {msg.ok && <p role="status" className="notice" style={{ margin: 0 }}>{msg.ok}</p>}
    </form>
  );
}

// Rows of a book and a line about it. With `fixed`, the number of rows cannot change.
export function BookRows({ books, initial = [], fixed = 0 }) {
  const [rows, setRows] = useState(() => {
    const start = initial.map(([book, note], i) => ({ key: i, book, note }));
    while (start.length < (fixed || 1)) start.push({ key: start.length, book: '', note: '' });
    return start;
  });
  const set = (i, patch) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const up = (i) => setRows(rows.map((r, j) => (j === i - 1 ? rows[i] : j === i ? rows[i - 1] : r)));
  const add = () => setRows([...rows, { key: Math.max(...rows.map((r) => r.key)) + 1, book: '', note: '' }]);
  return (
    <fieldset className="stack" style={{ border: 0, padding: 0, margin: 0, gap: 14 }}>
      <legend style={{ fontWeight: 600, marginBottom: 10 }}>Books, in order</legend>
      {rows.map((r, i) => (
        <div key={r.key} className="card" style={{ gap: 10, padding: 16 }}>
          <label className="field">Book {i + 1}
            <select className="input" name="book" required value={r.book} onChange={(e) => set(i, { book: e.target.value })}>
              <option value="">Choose a book</option>
              {books.map((b) => <option key={b.slug} value={b.slug}>{b.title} · {b.author}</option>)}
            </select>
          </label>
          <label className="field">Why read it<textarea className="input" name="note" rows={2} required maxLength={400} value={r.note} onChange={(e) => set(i, { note: e.target.value })} /></label>
          <div className="row" style={{ gap: 8 }}>
            {i > 0 && <button type="button" className="btn btn-line btn-sm" onClick={() => up(i)} aria-label={`Move book ${i + 1} up`}>Move up</button>}
            {!fixed && rows.length > 1 && <button type="button" className="btn btn-line btn-sm" onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={`Remove book ${i + 1}`}>Remove</button>}
          </div>
        </div>
      ))}
      {!fixed && <div><button type="button" className="btn btn-line btn-sm" onClick={add}>Add another book</button></div>}
    </fieldset>
  );
}
