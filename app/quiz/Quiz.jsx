'use client';
import { useState } from 'react';
import Link from 'next/link';
import { coverColor } from '@/lib/data';

function Chip({ on, onClick, children }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={`chip${on ? ' on' : ''}`}>{children}</button>;
}

export default function Quiz({ books, moods, languages, genres }) {
  const [step, setStep] = useState(0);
  const [loved, setLoved] = useState([]);
  const [mood, setMood] = useState([]);
  const [lang, setLang] = useState([]);
  const toggle = (arr, set, v, max = 99) => set(arr.includes(v) ? arr.filter((x) => x !== v) : arr.length < max ? [...arr, v] : arr);

  const lovedBooks = books.filter((b) => loved.includes(b.slug));
  const results = books
    .filter((b) => !loved.includes(b.slug))
    .filter((b) => !lang.length || lang.includes(b.language))
    .map((b) => {
      const genreTwin = lovedBooks.find((l) => l.genre === b.genre);
      const moodTwin = !genreTwin && lovedBooks.find((l) => l.moods.some((m) => b.moods.includes(m)));
      const sharedMood = moodTwin && b.moods.find((m) => moodTwin.moods.includes(m));
      const moodHit = b.moods.find((m) => mood.includes(m));
      const score = (genreTwin || moodTwin ? 2 : 0) + (moodHit ? 2 : 0) + lovedBooks.filter((l) => l.moods.some((m) => b.moods.includes(m))).length;
      const why = [genreTwin && `Same genre as ${genreTwin.title} (${genres.find((g) => g.slug === b.genre)?.name.toLowerCase()})`, moodTwin && `${moods.find((m) => m.slug === sharedMood)?.name}, like ${moodTwin.title}`, moodHit && `fits your ${moods.find((m) => m.slug === moodHit)?.name.toLowerCase()} mood`].filter(Boolean).join(', and ');
      return { b, score, why: why ? why.charAt(0).toUpperCase() + why.slice(1) + '.' : b.summary };
    })
    // With no loved books or moods picked there is nothing to match on, so show everything.
    .filter((r) => r.score > 0 || (!loved.length && !mood.length))
    .sort((x, y) => y.score - x.score)
    .slice(0, 6);

  const steps = ['Books you loved', 'Mood', 'Language', 'Your picks'];
  return (
    <section className="wrap section stack" style={{ gap: 28, maxWidth: 1000 }}>
      <p className="eyebrow">Taste quiz · step {step + 1} of 4: {steps[step]}</p>
      <div aria-hidden="true" style={{ height: 6, background: 'var(--line)', borderRadius: 3 }}><div style={{ height: 6, width: `${(step + 1) * 25}%`, background: 'var(--blue-500)', borderRadius: 3 }} /></div>

      {step === 0 && (<>
        <h1 style={{ fontSize: 40 }}>Pick up to three books you loved</h1>
        <div className="row" style={{ gap: 10 }}>{books.map((b) => <Chip key={b.slug} on={loved.includes(b.slug)} onClick={() => toggle(loved, setLoved, b.slug, 3)}>{b.title}</Chip>)}</div>
      </>)}
      {step === 1 && (<>
        <h1 style={{ fontSize: 40 }}>What are you in the mood for?</h1>
        <div className="row" style={{ gap: 10 }}>{moods.map((m) => <Chip key={m.slug} on={mood.includes(m.slug)} onClick={() => toggle(mood, setMood, m.slug)}>{m.name}</Chip>)}</div>
      </>)}
      {step === 2 && (<>
        <h1 style={{ fontSize: 40 }}>Which languages do you read?</h1>
        <p className="muted" style={{ margin: 0 }}>Leave empty for any language.</p>
        <div className="row" style={{ gap: 10 }}>{languages.map((l) => <Chip key={l.slug} on={lang.includes(l.slug)} onClick={() => toggle(lang, setLang, l.slug)}>{l.name}</Chip>)}</div>
      </>)}
      {step === 3 && (<>
        <h1 style={{ fontSize: 40 }}>Your picks</h1>
        {results.length === 0 ? <p className="muted">No matches yet. Go back and try another mood or language.</p> : (
          <div className="grid">{results.map(({ b, why }) => (
            <article key={b.slug} className="card">
              <Link href={`/book/${b.slug}`} className={b.cover ? 'cover photo' : 'cover'} style={{ background: coverColor(b), height: 180 }} aria-label={`${b.title} by ${b.author}`}>{b.cover ? <img src={b.cover} alt="" loading="lazy" /> : <><span>{b.title}</span><small>{b.author}</small></>}</Link>
              <p className="reason">{why}</p>
              <div className="row" style={{ gap: 8 }}>
                <a href={`/go/${b.slug}/amazon`} rel="sponsored nofollow" className="btn btn-dark btn-sm" style={{ flex: '1 1 110px' }}>Buy on Amazon</a>
                <a href={`/go/${b.slug}/flipkart`} rel="sponsored nofollow" className="btn btn-line btn-sm" style={{ flex: '1 1 110px' }}>Flipkart</a>
              </div>
            </article>))}
          </div>)}
        <p style={{ margin: 0 }}>Want more ideas? <Link href="/lists">Browse our lists</Link>.</p>
      </>)}

      <div className="row">
        {step > 0 && <button type="button" className="btn btn-line" onClick={() => setStep(step - 1)}>Back</button>}
        {step < 3 && <button type="button" className="btn btn-primary" onClick={() => setStep(step + 1)}>{step === 2 ? 'See my picks' : 'Next'}</button>}
        {step === 3 && <button type="button" className="btn btn-line" onClick={() => { setStep(0); setLoved([]); setMood([]); setLang([]); }}>Retake the quiz</button>}
      </div>
    </section>
  );
}
