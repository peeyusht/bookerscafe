import 'server-only';
import { findEditions, isbn13, lookupIsbn, mapLimit, sameBook } from './lookup.js';
import { suggestBooks, suggestDetails } from './suggest.js';

// Turns ISBNs, titles or a theme into drafts for the editor to check. Nothing here writes to the
// database: callers save the drafts, so this works the same from the admin area, the weekly schedule
// and scripts. `cat` is the catalogue: { books, genres, moods, languages }.

// Finds the book, then asks the AI to draft the genre, moods and summary. Facts from the book
// databases win over the AI's guesses; the language falls back to the AI's when no database has it.
export async function findAndSuggest(isbn, cat, found) {
  const b = found ?? (await lookupIsbn(isbn));
  if (!b) return null;
  const s = await suggestDetails(b, cat);
  const language = cat.languages.find((l) => l.code === b.language)?.slug || (b.language ? '' : s?.language ?? '');
  return { title: b.title, author: b.author, language, languageCode: b.language, publisher: b.publisher, year: b.year, source: b.source, cover: b.cover,
    genre: s?.genre ?? '', moods: s?.moods ?? [], summary: s?.summary ?? '', ai: Boolean(s) };
}

// Reads "Title — Author" lines (a dash, | or a tab between them), with an optional third part naming
// the language to look for, such as "Godaan — Premchand — Hindi".
export function parseTitles(text, languages) {
  const lang = (s) => {
    const t = String(s ?? '').trim().toLowerCase();
    return languages.find((l) => l.slug === t || l.code === t || l.name.toLowerCase() === t)?.slug ?? '';
  };
  return String(text ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const [title, author, language] = line.split(/\s+[—–-]\s+|\s*[|\t]\s*/).map((p) => p.trim());
    return { line, title, author: author ?? '', language: lang(language) };
  });
}

// True when the catalogue or drafts already have this title by this author, in any edition.
const already = (want, docs) => docs.some((d) => d.title && sameBook(want, d));

// Finds the best print edition of one title: in the wanted language (English if none is named),
// Indian, with a cover, where there is one. Only the top few are looked up, so the free databases
// are not flooded. A lookup that fails throws, so the book is reported as "try again later", not as "not found".
async function bestEdition(want, cat, taken) {
  let lang = cat.languages.find((l) => l.slug === want.language)?.code ?? 'en'; // no language named: English
  let eds = (await findEditions(want.title, want.author, lang)).filter((e) => !taken.has(e.isbn));
  // No edition in that language has an ISBN on record: an English translation is the next best thing.
  if (!eds.length && lang !== 'en') eds = (await findEditions(want.title, want.author, (lang = 'en'))).filter((e) => !taken.has(e.isbn));
  eds = eds.slice(0, 5);
  for (const e of eds) {
    const b = await lookupIsbn(e.isbn);
    // The editor's (or Claude's) title and author are kept: the databases' are often untidy, such as
    // "A suitable boy" or "Raag Darbari [Paperback] [Jul 20, 2012]". The database's own are kept too, for
    // the AI only: a full title such as "Picture imperfect and other Byomkesh Bakshi mysteries" says
    // what the book is.
    if (b) return { isbn: e.isbn, b: { ...b, title: want.title, author: want.author, recordTitle: b.title, recordAuthor: b.author, language: b.language || e.language || lang } };
  }
  return null;
}

// Looks up each { title, author, language, reason } and returns drafts for the ones found.
// `drafts` are the drafts already saved. Returns { docs, notFound, failed, onSite, inDrafts }, each
// a list of the wanted books, so the caller can report what happened to every line.
export async function draftsFromTitles(wanted, cat, drafts, extra = {}) {
  const out = { docs: [], notFound: [], failed: [], onSite: [], inDrafts: [] };
  const taken = new Set([...cat.books.map((b) => b.isbn), ...drafts.map((d) => d.isbn)]);
  const fresh = [];
  for (const w of wanted) {
    if (!w.title || !w.author) out.notFound.push(w);
    else if (already(w, cat.books)) out.onSite.push(w);
    else if (already(w, drafts) || already(w, fresh)) out.inDrafts.push(w);
    else fresh.push(w);
  }
  const results = await mapLimit(fresh, 2, async (w) => { // two at a time: Open Library slows down busy callers
    const best = await bestEdition(w, cat, taken);
    return best && { isbn: best.isbn, ...(await findAndSuggest(best.isbn, cat, best.b)) };
  });
  results.forEach((r, i) => {
    const w = fresh[i];
    if (r.error) return out.failed.push(w);
    if (!r.value || taken.has(r.value.isbn)) return out.notFound.push(w);
    taken.add(r.value.isbn);
    out.docs.push({ found: true, ...r.value, ...(w.reason ? { reason: w.reason } : {}), ...extra });
  });
  return out;
}

// Asks Claude for books on a theme, then checks every one in the book databases. Books that cannot
// be found are dropped, so an invented title never becomes a draft.
export async function draftsFromTheme(theme, cat, drafts, n = 15) {
  const skip = [...cat.books, ...drafts].filter((b) => b.title).map((b) => `${b.title} by ${b.author}`);
  const wanted = await suggestBooks(theme, cat, skip, n);
  if (!wanted) return null;
  return { suggested: wanted.length, ...(await draftsFromTitles(wanted, cat, drafts, { theme })) };
}

// A draft the editor can publish as it is: everything a book needs is filled in.
export const isComplete = (d, cat) => Boolean(d.found && d.title && d.author && d.summary && d.moods?.length
  && cat.genres.some((g) => g.slug === d.genre) && cat.languages.some((l) => l.slug === d.language));

// Themes for the weekly top-up, one a week in turn.
export const THEMES = [
  'Modern Indian novels in English that book clubs in India love',
  'Classics of Hindi literature, in Hindi',
  'Marathi classics and favourites, in Marathi',
  'Bengali classics and detective stories, in Bengali or well-known English translations',
  'Tamil and Malayalam classics, in the original or well-known English translations',
  'Indian mythology retold for modern readers',
  'Gripping Indian thrillers and crime novels',
  'Indian history and politics for curious general readers',
  'Books for Indian students in Class 6 to 8 that go beyond the textbook',
  'Books for Indian students in Class 9 to 12 about science, maths and careers',
  'Short, cosy books by Indian writers to read in a weekend',
  'Popular science and big-idea non-fiction loved by Indian readers',
];
export const themeOfWeek = (date = new Date()) => THEMES[Math.floor(date.getTime() / (7 * 24 * 3600 * 1000)) % THEMES.length];

export { isbn13 };
