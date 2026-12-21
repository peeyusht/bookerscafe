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
      {msg.error && <p role="alert" style={{ color: '#9B1C1C', margin: 0, whiteSpace: 'pre-line' }}>{msg.error}</p>}
      {msg.ok && <p role="status" className="notice" style={{ margin: 0, whiteSpace: 'pre-line' }}>{msg.ok}</p>}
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

// The ISBN field with a Look up button. It fills only empty fields, so nothing typed is overwritten.
export function IsbnField({ lookup, defaultValue }) {
  const [msg, setMsg] = useState({});
  const [pending, start] = useTransition();
  function find(e) {
    const form = e.currentTarget.form;
    const field = (name) => form.elements.namedItem(name);
    setMsg({});
    start(async () => {
      let r;
      try { r = await lookup(field('isbn').value); } catch { r = { error: 'Something went wrong. Please try again.' }; }
      if (r.error) return setMsg({ error: r.error });
      field('isbn').value = r.isbn;
      const fill = (name, value) => { const el = field(name); if (el && value && !el.value) el.value = value; };
      fill('title', r.book.title);
      fill('author', r.book.author);
      fill('language', r.book.language);
      const b = r.book;
      const extra = [b.publisher, b.year].filter(Boolean).join(', ');
      const lang = !b.language && r.languageCode ? ` Its language (code “${r.languageCode}”) is not in Categories yet.` : '';
      setMsg({ ok: `Found in ${b.source}: ${b.title}${b.author ? ` by ${b.author}` : ''}${extra ? ` (${extra})` : ''}. Empty fields are filled in; please check they match your copy.${lang}` });
    });
  }
  return (
    <div className="stack" style={{ gap: 8 }}>
      <label className="field">ISBN, from the back cover
        <div className="row" style={{ gap: 8, flexWrap: 'nowrap' }}>
          <input className="input" name="isbn" required maxLength={30} defaultValue={defaultValue} style={{ flex: 1 }} />
          <button type="button" className="btn btn-line btn-sm" onClick={find} disabled={pending}>{pending ? 'Looking up…' : 'Look up'}</button>
        </div>
      </label>
      {msg.error && <p role="alert" style={{ color: '#9B1C1C', margin: 0 }}>{msg.error}</p>}
      {msg.ok && <p role="status" className="notice" style={{ margin: 0 }}>{msg.ok}</p>}
    </div>
  );
}

// Loads a .csv or .txt file into the form's ISBN box, where it can be checked before importing.
export function FilePicker({ target }) {
  const [err, setErr] = useState('');
  async function load(e) {
    const file = e.currentTarget.files?.[0];
    const box = e.currentTarget.form.elements.namedItem(target);
    setErr('');
    if (!file) return;
    if (file.size > 1_000_000 || !/\.(csv|txt)$/i.test(file.name)) return setErr('Please choose a .csv or .txt file under 1 MB. From Excel, use File › Save As › CSV.');
    box.value = await file.text();
  }
  return (
    <label className="field">Or load a spreadsheet saved as CSV
      <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={load} />
      {err && <span role="alert" style={{ color: '#9B1C1C' }}>{err}</span>}
    </label>
  );
}
