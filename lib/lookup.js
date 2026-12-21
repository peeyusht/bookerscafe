// Finds a book's details from its ISBN-13: Open Library first, then Google Books if a key is set.
// Only the facts are used (title, author, language). Summaries stay the editor's own words.
const HEADERS = { 'User-Agent': 'Bookerscafe/1.0 (+https://bookerscafe.com)', Accept: 'application/json' };

// Open Library gives MARC language codes; the site's languages use two-letter codes.
const MARC = { eng: 'en', hin: 'hi', mar: 'mr', ben: 'bn', tam: 'ta', mal: 'ml', guj: 'gu', kan: 'kn', tel: 'te', pan: 'pa', urd: 'ur', ori: 'or', asm: 'as', san: 'sa', nep: 'ne' };

async function get(url) {
  const res = await fetch(url, { headers: HEADERS, cache: 'no-store', signal: AbortSignal.timeout(8000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

const year = (s) => String(s ?? '').match(/\d{4}/)?.[0] ?? '';

async function openLibrary(isbn) {
  const [data, edition] = await Promise.all([
    get(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`),
    get(`https://openlibrary.org/isbn/${isbn}.json`).catch(() => null), // only needed for the language
  ]);
  const d = data?.[`ISBN:${isbn}`];
  if (!d?.title) return null;
  const lang = edition?.languages?.[0]?.key?.split('/').pop() ?? '';
  return {
    title: d.title, author: d.authors?.[0]?.name ?? '', language: MARC[lang] ?? lang,
    publisher: d.publishers?.[0]?.name ?? '', year: year(d.publish_date), source: 'Open Library',
  };
}

async function googleBooks(isbn) {
  const key = process.env.GOOGLE_BOOKS_API_KEY;
  if (!key) return null;
  const v = (await get(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&key=${encodeURIComponent(key)}`))?.items?.[0]?.volumeInfo;
  if (!v?.title) return null;
  return {
    title: v.title, author: v.authors?.[0] ?? '', language: v.language ?? '',
    publisher: v.publisher ?? '', year: year(v.publishedDate), source: 'Google Books',
  };
}

const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

// Returns the details, or null if no source knows the ISBN. Throws if a source failed and none found it,
// so an outage is not mistaken for "not found".
export async function lookupIsbn(isbn) {
  let failed = false;
  for (const source of [openLibrary, googleBooks]) {
    try {
      const b = await source(isbn);
      if (b) return { title: clip(b.title, 200), author: clip(b.author, 120), language: clip(b.language, 3).toLowerCase(), publisher: clip(b.publisher, 80), year: b.year, source: b.source };
    } catch { failed = true; }
  }
  if (failed) throw new Error('Book lookup unavailable');
  return null;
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
