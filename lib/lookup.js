// Finds a book's details from its ISBN-13: Open Library first, then Google Books if a key is set.
// The publisher's description is returned only so lib/suggest.js can read it; it is never stored or shown.
const HEADERS = { 'User-Agent': 'Bookerscafe/1.0 (+https://www.bookerscafe.com)', Accept: 'application/json' };

// Open Library gives MARC language codes; the site's languages use two-letter codes.
const MARC = { eng: 'en', hin: 'hi', mar: 'mr', ben: 'bn', tam: 'ta', mal: 'ml', guj: 'gu', kan: 'kn', tel: 'te', pan: 'pa', urd: 'ur', ori: 'or', asm: 'as', san: 'sa', nep: 'ne' };

async function get(url, retry = true) {
  const res = await fetch(url, { headers: HEADERS, cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if ((res.status === 429 || res.status === 503) && retry) { // busy: wait a moment and try once more
    await new Promise((r) => setTimeout(r, 2000));
    return get(url, false);
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const year = (s) => String(s ?? '').match(/\d{4}/)?.[0] ?? '';
const textOf = (d) => (typeof d === 'string' ? d : d?.value ?? '');

async function openLibrary(isbn) {
  const [data, edition] = await Promise.all([
    get(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`),
    get(`https://openlibrary.org/isbn/${isbn}.json`).catch(() => null), // language, cover and work
  ]);
  const d = data?.[`ISBN:${isbn}`];
  if (!d?.title) return null;
  const workKey = edition?.works?.[0]?.key;
  const work = /^\/works\/OL\d+W$/.test(workKey ?? '') ? await get(`https://openlibrary.org${workKey}.json`).catch(() => null) : null;
  const lang = edition?.languages?.[0]?.key?.split('/').pop() ?? '';
  const coverId = edition?.covers?.find((c) => c > 0) ?? d.cover?.large?.match(/\/id\/(\d+)-/)?.[1];
  return {
    title: d.title, author: d.authors?.[0]?.name ?? '', language: MARC[lang] ?? lang,
    publisher: d.publishers?.[0]?.name ?? '', year: year(d.publish_date), source: 'Open Library',
    cover: coverId ? `https://covers.openlibrary.org/b/id/${coverId}-L.jpg` : '',
    subjects: [...(d.subjects ?? []).map((s) => s.name), ...(work?.subjects ?? [])],
    description: textOf(edition?.description) || textOf(work?.description),
    work: workKey ?? '', // the same for every edition of the book, so it catches duplicates
  };
}

async function googleBooks(isbn) {
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  if (!key) return null;
  const v = (await get(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&key=${encodeURIComponent(key)}`))?.items?.[0]?.volumeInfo;
  if (!v?.title) return null;
  const thumb = v.imageLinks?.thumbnail ?? '';
  return {
    title: v.title, author: v.authors?.[0] ?? '', language: v.language ?? '',
    publisher: v.publisher ?? '', year: year(v.publishedDate), source: 'Google Books',
    cover: thumb.startsWith('http://books.google.com/books/content?') ? thumb.replace('http://', 'https://').replace('&edge=curl', '') : '',
    subjects: v.categories ?? [], description: v.description ?? '', work: '',
  };
}

const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// Returns the details, or null if no source knows the ISBN. Throws if a source failed and none found it,
// so an outage is not mistaken for "not found". A later source fills gaps the first one left.
export async function lookupIsbn(isbn) {
  let failed = false;
  let b = null;
  for (const source of [openLibrary, googleBooks]) {
    if (b && b.language && b.cover && b.description) break;
    try {
      const more = await source(isbn);
      if (more) b = b ? { ...b, language: b.language || more.language, cover: b.cover || more.cover, description: b.description || more.description, subjects: b.subjects.length ? b.subjects : more.subjects, work: b.work || more.work } : more;
    } catch { failed = true; }
  }
  if (!b) {
    if (failed) throw new Error('Book lookup unavailable');
    return null;
  }
  return {
    title: clip(b.title, 200), author: clip(b.author, 120), language: clip(b.language, 3).toLowerCase(), publisher: clip(b.publisher, 80), year: b.year, source: b.source,
    cover: b.cover, subjects: [...new Set(b.subjects.map((s) => clip(s, 60)))].slice(0, 15), description: clip(b.description, 2000),
    work: /^\/works\/OL\d+W$/.test(b.work ?? '') ? b.work : '',
  };
}

// True when a found record is plainly the same book: the title matches (ignoring case, punctuation and
// subtitles; for a title like "गोदान (Godaan)" its English letters) and the author's surname appears.
const words = (t) => String(t ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export function sameBook(ours, found) {
  const bare = (t) => words(t).replace(/^(the|a|an) /, '').replace(/ (the|a|an)$/, ''); // "NAMESAKE, THE" is "The Namesake"
  const a = bare(ours.title);
  const b = bare(found?.title);
  const surname = words(ours.author).split(' ').at(-1);
  return Boolean(a && b && surname && (b === a || b.startsWith(`${a} `) || a.startsWith(`${b} `)) && words(found.author).includes(surname));
}

// Accepts ISBN-13 or ISBN-10, checks the check digit, and returns ISBN-13 (or null).
export function isbn13(raw) {
  const s = String(raw ?? '').replace(/[\s-]/g, '').toUpperCase();
  const sum13 = (d) => [...d].reduce((t, c, i) => t + c * (i % 2 ? 3 : 1), 0);
  if (/^97[89]\d{10}$/.test(s)) return sum13(s) % 10 === 0 ? s : null;
  if (!/^\d{9}[\dX]$/.test(s)) return null;
  if ([...s].reduce((t, c, i) => t + (c === 'X' ? 10 : +c) * (10 - i), 0) % 11) return null;
  const d = `978${s.slice(0, 9)}`;
  return d + ((10 - (sum13(d) % 10)) % 10);
}

// Not ordinary print books: audiobooks, e-books and large-print editions make poor listings.
const NOT_PRINT = /audio|\bcd\b|mp3|cassette|e-?book|kindle|electronic|large print/i;
const AUDIO_HOUSE = /audio|recorded books|blackstone|brilliance|books talk|tantor|highbridge|thorndike|large print/i;
// "Volume 2", "Part IV" and the like: one volume of a longer work.
const VOLUME = /\b(vol(ume)?|part|book|khand|bhag)\.?\s*([0-9]+|[ivx]+)\b/i;
const isIndian = (isbn) => /^978(81|93)/.test(isbn);

// Finds the print editions of a book from its title and author: Open Library's search finds the work,
// and its edition list gives each edition's ISBN, format, language and cover. Google Books (if a key is
// set) adds ISBNs it knows. Returns [{ isbn, language, cover, indian }] for `language` (a two-letter
// code, default English), best first: that language, then Indian editions, then ones with a cover. Throws if a
// source failed and nothing was found, so an outage is not mistaken for "not found".
export async function findEditions(title, author, language = 'en') {
  const want = { title, author };
  const volume = VOLUME.test(title);
  const eds = new Map();
  const add = (isbn, e) => { const i = isbn13(isbn); if (i && !eds.has(i)) eds.set(i, { isbn: i, indian: isIndian(i), ...e }); };
  let failed = false;
  try {
    let docs = [];
    for (const q of [{ title, author }, { title }, { q: `${title} ${author}` }]) { // then without the author, whose spelling varies, then free text
      const r = await get(`https://openlibrary.org/search.json?${new URLSearchParams({ ...q, fields: 'key,title,author_name', limit: '10' })}`);
      docs = (r?.docs ?? []).filter((d) => /^\/works\/OL\d+W$/.test(d.key) && sameBook(want, { title: d.title, author: (d.author_name ?? []).join(' ') }));
      if (docs.length) break;
    }
    for (const d of docs.slice(0, 2)) {
      for (const e of (await get(`https://openlibrary.org${d.key}/editions.json?limit=100`))?.entries ?? []) {
        if (NOT_PRINT.test(e.physical_format ?? '') || AUDIO_HOUSE.test((e.publishers ?? []).join(' ')) || /lib\/e\b/i.test(e.title ?? '')) continue;
        if (!volume && VOLUME.test(`${e.title ?? ''} ${e.subtitle ?? ''}`)) continue;
        const lang = e.languages?.[0]?.key?.split('/').pop() ?? '';
        const info = { language: MARC[lang] ?? lang, cover: Boolean(e.covers?.some((c) => c > 0)), work: d.key };
        [...(e.isbn_13 ?? []), ...(e.isbn_10 ?? [])].forEach((i) => add(i, info));
      }
    }
  } catch { failed = true; }
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  if (key) {
    try {
      const q = `intitle:"${title.replace(/"/g, '')}" inauthor:"${author.replace(/"/g, '')}"`;
      for (const { volumeInfo: v } of (await get(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&printType=books&maxResults=20&key=${encodeURIComponent(key)}`))?.items ?? []) {
        if (!sameBook(want, { title: v?.title, author: (v?.authors ?? []).join(' ') }) || (!volume && VOLUME.test(v.title ?? ''))) continue;
        (v.industryIdentifiers ?? []).forEach((i) => add(i.identifier, { language: v.language ?? '', cover: Boolean(v.imageLinks) }));
      }
    } catch { failed = true; }
  }
  if (!eds.size && failed) throw new Error('Book search unavailable');
  // Editions in another language are translations, so they are left out. When the language is not
  // recorded, the ISBN's country is the clue: English books from English-language or Indian publishers
  // (978-0, 978-1, 978-81, 978-93), and Indian-language books from Indian ones.
  const plausible = (e) => (e.language ? e.language === language : e.indian || (language === 'en' && /^97[89][01]/.test(e.isbn)));
  const score = (e) => (e.language === language ? 4 : 0) + (e.indian ? 2 : 0) + (e.cover ? 1 : 0);
  return [...eds.values()].filter(plausible).sort((x, y) => score(y) - score(x));
}

// Runs fn over items, a few at a time, and returns [{ value } | { error }] in order.
export async function mapLimit(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]).then((value) => ({ value }), (error) => ({ error }));
    }
  }));
  return out;
}
