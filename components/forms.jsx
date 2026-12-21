'use client';
import { useState } from 'react';

async function post(url, body) {
  const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
  return data;
}

export function NewsletterForm({ compact = false, interests = [] }) {
  const [state, setState] = useState({ status: 'idle', msg: '' });
  const [picked, setPicked] = useState([]);

  async function onSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState({ status: 'sending', msg: '' });
    try {
      await post('/api/subscribe', { name: f.get('name'), email: f.get('email'), consent: f.get('consent') === 'on', interests: picked, page: location.pathname, website: f.get('website') });
      setState({ status: 'done', msg: 'Thanks. Check your inbox for a confirmation link.' });
    } catch (err) { setState({ status: 'error', msg: err.message }); }
  }

  if (state.status === 'done') return <p role="status" className="notice">{state.msg}</p>;

  return (
    <form onSubmit={onSubmit} className="stack" style={{ gap: 14, width: '100%', maxWidth: compact ? 560 : 640 }}>
      <div className="row">
        <label className="sr" htmlFor="nl-name">Your name</label>
        <input className="input" id="nl-name" name="name" placeholder="Your name" required autoComplete="name" />
        <label className="sr" htmlFor="nl-email">Email address</label>
        <input className="input" id="nl-email" name="email" type="email" placeholder="you@example.com" required autoComplete="email" />
      </div>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
      {interests.length > 0 && (
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend style={{ fontSize: 15, fontWeight: 500, marginBottom: 8 }}>Pick up to three interests</legend>
          <div className="row" style={{ gap: 8 }}>
            {interests.map((it) => {
              const on = picked.includes(it);
              return (
                <button type="button" key={it} aria-pressed={on} className={`chip${on ? ' on' : ''}`} style={{ fontSize: 14, padding: '9px 14px' }}
                  onClick={() => setPicked(on ? picked.filter((x) => x !== it) : picked.length < 3 ? [...picked, it] : picked)}>{it}</button>
              );
            })}
          </div>
        </fieldset>
      )}
      <label style={{ display: 'flex', gap: 10, fontSize: 14, alignItems: 'flex-start', textAlign: 'left' }}>
        <input type="checkbox" name="consent" required style={{ marginTop: 4 }} />
        <span>I am 18 or over and agree that Bookerscafe may email me its newsletter and keep my details for that. See the <a href="/privacy">privacy policy</a>.</span>
      </label>
      <div><button className="btn btn-primary" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Subscribing…' : 'Subscribe'}</button></div>
      {state.status === 'error' && <p role="alert" style={{ color: '#9B1C1C', margin: 0 }}>{state.msg}</p>}
    </form>
  );
}

export function EnquiryForm({ type = 'publisher', types = null }) {
  const [state, setState] = useState({ status: 'idle', msg: '' });
  async function onSubmit(e) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setState({ status: 'sending', msg: '' });
    try {
      await post('/api/enquiry', { ...f, type: f.type || type, consent: f.consent === 'on' });
      setState({ status: 'done', msg: 'Thank you. We will reply within two working days.' });
    } catch (err) { setState({ status: 'error', msg: err.message }); }
  }
  if (state.status === 'done') return <p role="status" className="notice">{state.msg}</p>;
  return (
    <form onSubmit={onSubmit} className="stack" style={{ gap: 16, maxWidth: 640 }}>
      {types && (
        <label className="field">Topic
          <select className="input" name="type" defaultValue={types[0][0]}>{types.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
      )}
      <label className="field">Company or organisation<input className="input" name="company" autoComplete="organization" /></label>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <label className="field" style={{ flex: '1 1 240px' }}>Your name<input className="input" name="name" required autoComplete="name" /></label>
        <label className="field" style={{ flex: '1 1 240px' }}>Job title<input className="input" name="position" autoComplete="organization-title" /></label>
      </div>
      <div className="row" style={{ alignItems: 'flex-start' }}>
        <label className="field" style={{ flex: '1 1 240px' }}>Email<input className="input" name="email" type="email" required autoComplete="email" /></label>
        <label className="field" style={{ flex: '1 1 240px' }}>Phone (optional)<input className="input" name="phone" type="tel" autoComplete="tel" /></label>
      </div>
      <label className="field">Message<textarea className="input" name="message" rows={5} required /></label>
      <input type="text" name="website_hp" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ display: 'none' }} />
      <label style={{ display: 'flex', gap: 10, fontSize: 14, alignItems: 'flex-start' }}>
        <input type="checkbox" name="consent" required style={{ marginTop: 4 }} />
        <span>I agree that Bookerscafe may store these details in its CRM (run by Pavak Technologies) to reply to me. See the <a href="/privacy">privacy policy</a>.</span>
      </label>
      <div><button className="btn btn-primary" disabled={state.status === 'sending'}>{state.status === 'sending' ? 'Sending…' : 'Send enquiry'}</button></div>
      {state.status === 'error' && <p role="alert" style={{ color: '#9B1C1C', margin: 0 }}>{state.msg}</p>}
    </form>
  );
}

// One button that acts on the token from an email link (confirm or unsubscribe).
export function TokenAction({ url, token, label, done, next }) {
  const [state, setState] = useState({ status: 'idle', msg: '' });
  if (!token) return <p className="notice">Please open this page from the link in your Bookerscafe email.</p>;
  async function onClick() {
    setState({ status: 'sending', msg: '' });
    try {
      await post(url, { token });
      setState({ status: 'done', msg: done });
    } catch (err) { setState({ status: 'error', msg: err.message }); }
  }
  if (state.status === 'done') return <div className="stack"><p role="status" className="notice">{state.msg}</p><a href={next[0]}>{next[1]}</a></div>;
  return (
    <div className="stack" style={{ alignItems: 'flex-start' }}>
      <button type="button" className="btn btn-primary" onClick={onClick} disabled={state.status === 'sending'}>{state.status === 'sending' ? 'One moment…' : label}</button>
      {state.status === 'error' && <p role="alert" style={{ color: '#9B1C1C', margin: 0 }}>{state.msg}</p>}
    </div>
  );
}
