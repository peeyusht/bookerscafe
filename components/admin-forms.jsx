'use client';
import { useEffect, useRef, useState, useTransition } from 'react';

// Submits to a server action without clearing the fields, so a mistake never loses typing.
export function ActionForm({ action, label, busy = 'Saving…', small = false, wide = false, clear = false, children }) {
  const [msg, setMsg] = useState({});
  const [pending, start] = useTransition();
  function onSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    setMsg({});
    start(async () => {
      try {
        const r = (await action(f)) ?? {};
        if (clear && r.ok) form.reset(); // done with what was typed, as with the wishlist
        setMsg(r);
      } catch (err) {
        if (String(err?.digest).startsWith('NEXT_')) throw err; // a redirect after saving
        setMsg({ error: 'Something went wrong. Your typing is still here; please try again.' });
      }
    });
  }
  return (
    <form onSubmit={onSubmit} className="stack" style={{ gap: small ? 8 : 18, maxWidth: wide ? 'none' : 760 }}>
      {children}
      <div><button className={`btn ${small ? 'btn-line btn-sm' : 'btn-primary'}`} disabled={pending}>{pending ? busy : label}</button></div>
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
export function IsbnField({ lookup, defaultValue, editing = '' }) {
  const [msg, setMsg] = useState({});
  const [pending, start] = useTransition();
  function find(e) {
    const form = e.currentTarget.form;
    const field = (name) => form.elements.namedItem(name);
    setMsg({});
    start(async () => {
      let r;
      try { r = await lookup(field('isbn').value, editing); } catch { r = { error: 'Something went wrong. Please try again.' }; }
      if (r.error) return setMsg({ error: r.error });
      field('isbn').value = r.isbn;
      const b = r.book;
      const fill = (name, value) => { const el = field(name); if (el && value && !el.value) el.value = value; };
      fill('title', b.title);
      fill('author', b.author);
      fill('language', b.language);
      fill('genre', b.genre);
      fill('summary', b.summary);
      const boxes = [...form.querySelectorAll('input[name="moods"]')];
      if (!boxes.some((x) => x.checked)) boxes.forEach((x) => { x.checked = b.moods.includes(x.value); });
      if (b.cover) form.dispatchEvent(new CustomEvent('bc:cover', { detail: b.cover }));
      const extra = [b.publisher, b.year].filter(Boolean).join(', ');
      const lang = !b.language && b.languageCode ? ` Its language (code “${b.languageCode}”) is not in Categories yet.` : '';
      const ai = b.ai ? ' The genre, moods and summary are AI suggestions: please read and edit them.' : ' The AI could not suggest a genre, moods or summary, so please add those.';
      setMsg({ ok: `Found in ${b.source}: ${b.title}${b.author ? ` by ${b.author}` : ''}${extra ? ` (${extra})` : ''}. Empty fields are filled in; please check they match your copy.${lang}${ai}` });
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

// Shrinks a photo in the browser to at most 900 px tall, as a JPEG, so uploads stay small.
async function shrink(file) {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 900 / img.height, 600 / img.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('shrink'))), 'image/jpeg', 0.85));
}

// The cover picture: found by Look up, chosen from another edition, or uploaded. Its address goes in a
// hidden "cover" field. `check` is Claude's last look at the saved picture, shown while it is unchanged.
export function CoverField({ upload, findOthers, defaultValue = '', check = null, title = '' }) {
  const [url, setUrl] = useState(defaultValue);
  const [err, setErr] = useState('');
  const [others, setOthers] = useState(null);
  const [pending, start] = useTransition();
  const [finding, startFind] = useTransition();
  const box = useRef(null);
  useEffect(() => {
    const form = box.current?.closest('form');
    const take = (e) => setUrl((now) => now || e.detail);
    form?.addEventListener('bc:cover', take);
    return () => form?.removeEventListener('bc:cover', take);
  }, []);
  function pick(e) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    setErr('');
    if (!file) return;
    if (!file.type.startsWith('image/')) return setErr('Please choose a photo.');
    start(async () => {
      try {
        const f = new FormData();
        f.append('file', await shrink(file), 'cover.jpg');
        const r = await upload(f);
        if (r.error) return setErr(r.error);
        setUrl(r.url);
      } catch { setErr('That photo could not be read. Please try a JPG or PNG.'); }
    });
  }
  function find() {
    const form = box.current.closest('form');
    const v = (name) => form.elements.namedItem(name)?.value ?? '';
    setErr('');
    setOthers(null);
    startFind(async () => {
      let r;
      try { r = await findOthers({ title: v('title'), author: v('author'), language: v('language'), isbn: v('isbn'), cover: url }); } catch { r = { error: 'Something went wrong. Please try again.' }; }
      if (r.error) return setErr(r.error);
      setOthers(r.covers);
    });
  }
  const checked = check && url && url === defaultValue ? check : null;
  return (
    <fieldset ref={box} className="coverpanel">
      <legend><h2>Cover</h2></legend>
      <input type="hidden" name="cover" value={url} />
      <div className="coverbig">
        {url ? <img src={url} alt={`Cover of ${title || 'this book'}`} /> : <div className="nocover">No cover. The site shows a coloured block with the title.</div>}
        {checked && <span className={`tag ${checked.ok ? 'ok' : 'bad'}`}>{checked.ok ? 'Looks right' : checked.note}</span>}
      </div>
      <p className="muted small">Check it is the front cover, not a title page, with no stickers or price tags.</p>
      <div className="stack" style={{ gap: 8 }}>
        <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>{pending ? 'Uploading…' : 'Upload a photo'}
          <input type="file" accept="image/*" onChange={pick} disabled={pending} className="sr" />
        </label>
        {findOthers && <button type="button" className="btn btn-line btn-sm" onClick={find} disabled={finding}>{finding ? 'Looking for editions…' : 'Find another edition’s cover'}</button>}
        {url && <button type="button" className="btn btn-line btn-sm danger" onClick={() => setUrl('')}>Remove cover</button>}
      </div>
      {err && <p role="alert" style={{ color: '#9B1C1C', margin: 0 }}>{err}</p>}
      {others && (
        <div className="stack" style={{ gap: 8 }}>
          <p className="small" style={{ margin: 0 }}>Click a cover to use it. The book keeps its own ISBN.</p>
          <div className="pickcovers">
            {others.map((o) => (
              <button key={o.url} type="button" onClick={() => { setUrl(o.url); setOthers(null); }} aria-label={`Use the cover of ISBN ${o.isbn}`}>
                <img src={o.url} alt="" />
              </button>
            ))}
          </div>
        </div>
      )}
    </fieldset>
  );
}

// Ticks (or clears) every draft that is ready to publish in the surrounding form.
export function TickAll() {
  const ref = useRef(null);
  const toggle = () => {
    const boxes = [...ref.current.form.querySelectorAll('input[name="isbn"]:not(:disabled)')];
    const on = boxes.some((b) => !b.checked);
    boxes.forEach((b) => { b.checked = on; });
  };
  return <button type="button" ref={ref} className="btn btn-line btn-sm" onClick={toggle}>Tick or clear all ready drafts</button>;
}
