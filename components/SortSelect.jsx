'use client';

// Sort order for the browse page. A GET form, so it works without JavaScript (the button);
// with JavaScript, choosing an option applies it straight away.
export function SortSelect({ params, value, options }) {
  return (
    <form action="/discover" className="row" style={{ gap: 8 }}>
      {Object.entries(params).filter(([k]) => k !== 'sort' && k !== 'n').map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <label htmlFor="sort" style={{ fontSize: 15, fontWeight: 700 }}>Sort</label>
      <select id="sort" name="sort" className="select" defaultValue={value} onChange={(e) => e.currentTarget.form.requestSubmit()}>
        {options.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
      </select>
      <noscript><button className="btn btn-line btn-sm">Apply</button></noscript>
    </form>
  );
}
