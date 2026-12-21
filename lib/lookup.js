// Finds a book's details from its ISBN-13: Open Library first, then Google Books if a key is set.
// The publisher's description is returned only so lib/suggest.js can read it; it is never stored or shown.
const HEADERS = { 'User-Agent': 'Bookerscafe/1.0 (+https://www.bookerscafe.com)', Accept: 'application/json' };

// Open Library gives MARC language codes; the site's languages use two-letter codes.
const MARC = { eng: 'en', hin: 'hi', mar: 'mr', ben: 'bn', tam: 'ta', mal: 'ml', guj: 'gu', kan: 'kn', tel: 'te', pan: 'pa', urd: 'ur', ori: 'or', asm: 'as', san: 'sa', nep: 'ne' };

async function get(url) {
  const res = await fetch(url, { headers: HEADERS, cache: 'no-store', signal: AbortSignal.timeout(8000) });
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
    subjects: v.categories ?? [], description: v.description ?? '',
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
      if (more) b = b ? { ...b, language: b.language || more.language, cover: b.cover || more.cover, description: b.description || more.description, subjects: b.subjects.length ? b.subjects : more.subjects } : more;
    } catch { failed = true; }
  }
  if (!b) {
    if (failed) throw new Error('Book lookup unavailable');
    return null;
  }
  return {
    title: clip(b.title, 200), author: clip(b.author, 120), language: clip(b.language, 3).toLowerCase(), publisher: clip(b.publisher, 80), year: b.year, source: b.source,
    cover: b.cover, subjects: [...new Set(b.subjects.map((s) => clip(s, 60)))].slice(0, 15), description: clip(b.description, 2000),
  };
}

// True when a found record is plainly the same book: the title matches (ignoring case, punctuation and
// subtitles; for a title like "गोदान (Godaan)" its English letters) and the author's surname appears.
const words = (t) => String(t ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export function sameBook(ours, found) {
  const a = words(ours.title);
  const b = words(found?.title);
  const surname = words(ours.author).split(' ').at(-1);
  return Boolean(a && b && surname && (b === a || b.startsWith(`${a} `) || a.startsWith(`${b} `)) && words(found.author).includes(surname));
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
