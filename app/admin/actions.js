'use server';
import { randomUUID } from 'node:crypto';
import { revalidatePath, updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { adminReady, endSession, requireAdmin, sendLoginLink, signInWith } from '@/lib/admin';
import { BOT_ERROR, isBot } from '@/lib/bots';
import { CATALOGUE_TAG, addDrafts, create, getCatalogue, getDraft, getDrafts, getIssues, remove, update } from '@/lib/catalogue';
import { COLORS, authorSlug, authorsOf, classes, inTag, slugify } from '@/lib/data';
import { draftsFromTheme, draftsFromTitles, findAndSuggest, isComplete, isbn13, parseTitles } from '@/lib/import';
import { CHECK_BATCH, coverStatus } from '@/lib/covers';
import { lookupIsbn, mapLimit, sameBook } from '@/lib/lookup';
import { aiReady, checkCover } from '@/lib/suggest';
import { COVER, OURS, dropCover, findOtherCovers, imageKind, keepCover, storeImage } from '@/lib/cover-store';
import { RESERVED, publishBook } from '@/lib/publish';
import { addToWishlist, describeRun, engineReady, getWishlist, rememberRemoved, removeFromWishlist, runBookEngine, saveEngineSettings, undoRun } from '@/lib/engine';
import { sendPreview } from '@/lib/newsletter';
import { countSent } from '@/lib/subscribers';

// Each action returns { error } or { ok } to show in the form, or redirects when done.
const text = (f, key, max) => String(f.get(key) ?? '').trim().slice(0, max);
const taken = (err) => err.code === 11000;
const has = (arr, slug) => arr.some((x) => x.slug === slug);

export async function requestLink(f) {
  if (!adminReady()) return { error: 'The admin area is not set up here.' };
  if (await isBot()) return { error: BOT_ERROR };
  const email = text(f, 'email', 200);
  // Sent after the reply, so timing does not reveal whether the address is right.
  after(() => sendLoginLink(email).catch((err) => console.error('Sign-in link failed:', err.code || err.name)));
  return { ok: 'If that address can sign in, a link is on its way. It works for 15 minutes.' };
}

export async function signIn(f) {
  if (!adminReady() || !(await signInWith(text(f, 'token', 200)))) return { error: 'This link has expired or was already used. Please ask for a new one at /admin/login.' };
  redirect('/admin');
}

export async function signOut() {
  await endSession();
  redirect('/admin/login');
}

// These addresses are admin pages, so no book can use them.

// Called by the Look up button with the typed ISBN, and the book's address when editing one.
// Fills the form; saves nothing.
export async function lookupBook(raw, editing = '') {
  await requireAdmin();
  const isbn = isbn13(String(raw ?? '').slice(0, 30));
  if (!isbn) return { error: 'That ISBN is not valid. Please check the digits on the back cover.' };
  const cat = await getCatalogue();
  const same = cat.books.find((b) => b.isbn === isbn && b.slug !== editing);
  if (same) return { error: `That ISBN is already used by “${same.title}”.` };
  let book;
  try { book = await findAndSuggest(isbn, cat); } catch { return { error: 'The book databases could not be reached. Please try again in a minute, or type the details.' }; }
  if (!book) return { error: 'No record found for this ISBN. Please type the details yourself.' };
  return { isbn, book };
}

const IMPORT_MAX = 100;

// The browser shrinks the photo before sending it, so it arrives small.
export async function uploadCover(f) {
  await requireAdmin();
  const file = f.get('file');
  if (!file || typeof file === 'string' || !file.size) return { error: 'Please choose a photo.' };
  if (file.size > 900_000) return { error: 'That photo is too large. Please choose a smaller one.' };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = imageKind(bytes);
  if (!kind) return { error: 'Please choose a JPG, PNG or WebP photo.' };
  try {
    return { url: await storeImage(bytes, kind) };
  } catch (err) {
    console.error('Cover upload failed:', err.name);
    return { error: 'The photo could not be uploaded. Please try again.' };
  }
}

// Looks up a pasted list of ISBNs and keeps each one as a draft to finish later.
export async function importIsbns(f) {
  await requireAdmin();
  const tokens = String(f.get('isbns') ?? '').slice(0, 100000).split(/[\s,;|"']+/).filter((t) => t.replace(/\D/g, '').length >= 9);
  const valid = [...new Set(tokens.map(isbn13).filter(Boolean))];
  const invalid = tokens.filter((t) => !isbn13(t));
  if (!valid.length) return { error: invalid.length ? `None of these are valid ISBNs: ${invalid.slice(0, 10).join(', ')}` : 'Please paste at least one ISBN.' };
  if (valid.length > IMPORT_MAX) return { error: `That is ${valid.length} ISBNs. Please import up to ${IMPORT_MAX} at a time.` };

  const cat = await getCatalogue();
  const { books } = cat;
  const onSite = new Set(books.map((b) => b.isbn));
  const drafted = new Set((await getDrafts()).map((d) => d.isbn));
  const fresh = valid.filter((i) => !onSite.has(i) && !drafted.has(i));
  const results = await mapLimit(fresh, 3, (isbn) => findAndSuggest(isbn, cat)); // gentle on the free databases
  const docs = [];
  const failed = [];
  results.forEach((r, i) => {
    const isbn = fresh[i];
    if (r.error) return failed.push(isbn);
    const b = r.value;
    docs.push(b ? { isbn, found: true, ...b } : { isbn, found: false, title: '', author: '', language: '', moods: [] });
  });
  await addDrafts(docs);

  const n = docs.filter((d) => d.found).length;
  const lines = [`Added ${docs.length} draft${docs.length === 1 ? '' : 's'}: ${n} found, ${docs.length - n} not found (type those details yourself).`];
  const noAi = docs.filter((d) => d.found && !d.ai).length;
  if (noAi) lines.push(`The AI could not suggest a genre, moods and summary for ${noAi} of them, so please fill those in.`);
  const skipped = (label, list) => list.length && lines.push(`${label}: ${list.length}${list.length <= 10 ? ` (${list.join(', ')})` : ''}.`);
  skipped('Already on the site', valid.filter((i) => onSite.has(i)));
  skipped('Already in drafts', valid.filter((i) => drafted.has(i)));
  skipped('Could not be checked, so not added; please try them again later', failed);
  skipped('Not valid ISBNs, skipped', invalid);
  return { ok: lines.join('\n') };
}

// Gives covers to books that have none, when the ISBN's record is clearly the same book.
export async function findCovers() {
  await requireAdmin();
  const missing = (await getCatalogue()).books.filter((b) => !b.cover);
  if (!missing.length) return { ok: 'Every book already has a cover.' };
  const results = await mapLimit(missing, 2, async (b) => {
    const found = await lookupIsbn(b.isbn);
    if (!found) return 'none';
    if (!sameBook(b, found)) return `other:${found.title}`;
    if (!found.cover) return 'none';
    const cover = await keepCover(found.cover);
    if (!OURS.test(cover)) return 'failed'; // Open Library too slow; try again later
    if (!(await update('books', b.slug, { cover }))) await dropCover(cover);
    return 'added';
  });
  const names = (kind) => missing.filter((_, i) => (results[i].value ?? 'failed').split(':')[0] === kind).map((b) => b.title);
  const added = names('added');
  if (added.length) updateTag(CATALOGUE_TAG);
  const lines = [`Covers added: ${added.length}${added.length ? ` (${added.join(', ')})` : ''}.`];
  const other = missing.map((b, i) => [b, results[i].value]).filter(([, r]) => r?.startsWith('other:'));
  if (other.length) lines.push(`Not added, because the ISBN belongs to a different book in Open Library, so please check these ISBNs against your copy:\n${other.map(([b, r]) => `• ${b.title} (ISBN ${b.isbn}) is listed as “${r.slice(6)}”`).join('\n')}`);
  if (names('none').length) lines.push(`No cover found: ${names('none').join(', ')}. You can upload a photo on the book’s page.`);
  if (names('failed').length) lines.push(`Could not be fetched just now, please try again later: ${names('failed').join(', ')}.`);
  return { ok: lines.join('\n') };
}

// Asks Claude to look at the covers of drafts and books not checked yet, a batch at a time,
// and keeps each answer with the picture it was about.
export async function checkCovers() {
  await requireAdmin();
  if (!aiReady()) return { error: 'Set ANTHROPIC_API_KEY in Vercel to check covers.' };
  const [{ books }, drafts] = await Promise.all([getCatalogue(), getDrafts()]);
  const todo = [...drafts.map((d) => ['drafts', d.isbn, d]), ...books.map((b) => ['books', b.slug, b])].filter(([, , b]) => coverStatus(b) === 'unchecked');
  if (!todo.length) return { ok: 'Every cover has been checked.' };
  const batch = todo.slice(0, CHECK_BATCH);
  const results = await mapLimit(batch, 4, async ([name, id, b]) => {
    const r = await checkCover(b);
    if (!r) return null;
    await update(name, id, { coverCheck: { cover: b.cover, ok: r.ok, note: r.note, at: new Date() } });
    return r;
  });
  updateTag(CATALOGUE_TAG);
  const done = results.filter((r) => r.value);
  const flagged = batch.filter((_, i) => results[i].value && !results[i].value.ok);
  const lines = [`Checked ${done.length} cover${done.length === 1 ? '' : 's'}.`];
  if (flagged.length) lines.push(`Flagged ${flagged.length}: ${flagged.map(([, , b]) => b.title).join('; ')}. They are marked below.`);
  else if (done.length) lines.push('None look wrong.');
  if (done.length < batch.length) lines.push(`${batch.length - done.length} could not be checked just now; please try again later.`);
  if (todo.length > batch.length) lines.push(`${todo.length - batch.length} more to check: press the button again.`);
  return { ok: lines.join('\n') };
}

// Covers of other editions of the same book, for the editor to choose from. Saves nothing.
export async function otherCovers(raw) {
  await requireAdmin();
  const title = String(raw?.title ?? '').trim().slice(0, 200);
  const author = String(raw?.author ?? '').trim().slice(0, 120);
  if (!title || !author) return { error: 'Please fill in the title and author first.' };
  const { languages } = await getCatalogue();
  const code = languages.find((l) => l.slug === raw?.language)?.code || 'en';
  let covers;
  try { covers = await findOtherCovers({ title, author, code, isbn: raw?.isbn, cover: raw?.cover }); } catch { return { error: 'The book databases could not be reached. Please try again in a minute.' }; }
  if (!covers.length) return { error: 'No other edition with a cover was found. You can upload a photo instead.' };
  return { covers };
}

// One line per book for the messages below: "Godaan (Premchand)".
const named = (list) => list.map((w) => `${w.title}${w.author ? ` (${w.author})` : ''}`).join('; ');

// Saves the drafts from draftsFromTitles() and says what happened to every book.
async function reportDrafts(r, lead) {
  await addDrafts(r.docs);
  const lines = [lead, `Added ${r.docs.length} draft${r.docs.length === 1 ? '' : 's'}${r.docs.length ? `: ${named(r.docs)}` : ''}.`];
  const noAi = r.docs.filter((d) => !d.ai).length;
  if (noAi) lines.push(`The AI could not suggest a genre, moods and summary for ${noAi} of them, so please fill those in.`);
  const say = (label, list) => list.length && lines.push(`${label}: ${named(list)}.`);
  say('Already on the site', r.onSite);
  say('Already in drafts', r.inDrafts);
  say('Not found in Open Library, so not added (add these by ISBN, or type them in)', r.notFound);
  say('Could not be checked just now, so not added; please try them again later', r.failed);
  return { ok: lines.filter(Boolean).join('\n') };
}

const TITLES_MAX = 30;

// Looks up pasted "Title — Author" lines and keeps each book found as a draft, choosing an Indian edition where there is one.
export async function importTitles(f) {
  await requireAdmin();
  const cat = await getCatalogue();
  const wanted = parseTitles(String(f.get('titles') ?? '').slice(0, 20000), cat.languages);
  if (!wanted.length) return { error: 'Please paste at least one line, such as “Raag Darbari — Shrilal Shukla”.' };
  if (wanted.length > TITLES_MAX) return { error: `That is ${wanted.length} lines. Please import up to ${TITLES_MAX} at a time.` };
  const noAuthor = wanted.filter((w) => !w.author);
  if (noAuthor.length) return { error: `Please add the author after a dash on these lines:\n${noAuthor.map((w) => w.line).slice(0, 10).join('\n')}` };
  let r;
  try { r = await draftsFromTitles(wanted, cat, await getDrafts()); } catch { return { error: 'The book databases could not be reached. Please try again in a minute.' }; }
  return reportDrafts(r, `Looked up ${wanted.length} book${wanted.length === 1 ? '' : 's'}.`);
}

// Asks Claude for books on a theme and keeps the ones found in the book databases as drafts.
export async function suggestDrafts(f) {
  await requireAdmin();
  const theme = text(f, 'theme', 300);
  const n = Math.min(20, Math.max(5, Number(f.get('count')) || 12));
  if (!theme) return { error: 'Please describe the books you want, such as “Marathi classics for Class 8”.' };
  const cat = await getCatalogue();
  let r;
  try { r = await draftsFromTheme(theme, cat, await getDrafts(), n); } catch { return { error: 'The book databases could not be reached. Please try again in a minute.' }; }
  if (!r) return { error: 'Claude could not suggest books just now. Please check ANTHROPIC_API_KEY, or try again in a minute.' };
  return reportDrafts(r, `Claude suggested ${r.suggested} book${r.suggested === 1 ? '' : 's'} for “${theme}”; each was checked in the book databases.`);
}

// Publishes the ticked drafts that have everything a book needs, as they are.
export async function publishDrafts(f) {
  await requireAdmin();
  const cat = await getCatalogue();
  const ticked = new Set(f.getAll('isbn').map((i) => isbn13(String(i))).filter(Boolean));
  const chosen = (await getDrafts()).filter((d) => ticked.has(d.isbn));
  if (!chosen.length) return { error: 'Please tick at least one draft.' };
  const ready = chosen.filter((d) => isComplete(d, cat) && authorSlug(d.author));
  const results = await mapLimit(ready, 3, async (d) => {
    const { result } = await publishBook(d, cat.books.length + ready.indexOf(d));
    if (result === 'added') await remove('drafts', d.isbn);
    return result;
  });
  const pick = (kind) => ready.filter((_, i) => (results[i].value ?? 'failed') === kind);
  if (pick('added').length) updateTag(CATALOGUE_TAG);
  const lines = [`Published ${pick('added').length} book${pick('added').length === 1 ? '' : 's'}${pick('added').length ? `: ${named(pick('added'))}` : ''}.`];
  const incomplete = chosen.filter((d) => !ready.includes(d));
  if (incomplete.length) lines.push(`Not published, because a genre, mood, language or summary is missing (open each to finish it): ${named(incomplete)}.`);
  if (pick('slug').length) lines.push(`Not published, because another book already uses the same page address (open each to choose one): ${named(pick('slug'))}.`);
  if (pick('failed').length) lines.push(`Could not be saved just now, please try again: ${named(pick('failed'))}.`);
  return { ok: lines.join('\n') };
}

export async function deleteDraft(f) {
  await requireAdmin();
  const isbn = isbn13(text(f, 'id', 30));
  if (isbn) await remove('drafts', isbn);
  redirect('/admin/books?deleted=1');
}

export async function saveBook(f) {
  await requireAdmin();
  const { books, genres, moods, languages } = await getCatalogue();
  const editing = text(f, 'editing', 100);
  const book = {
    title: text(f, 'title', 200), author: text(f, 'author', 120), isbn: isbn13(text(f, 'isbn', 30)),
    language: text(f, 'language', 60), genre: text(f, 'genre', 60), moods: f.getAll('moods').map(String).filter((m) => has(moods, m)), summary: text(f, 'summary', 600), cover: text(f, 'cover', 300),
  };
  if (book.cover && !COVER.test(book.cover)) return { error: 'That cover picture can’t be used. Please upload it again.' };
  if (!book.title || !book.author || !book.summary) return { error: 'Please fill in the title, author and summary.' };
  if (!authorSlug(book.author)) return { error: 'Please write the author’s name in English letters. It is used in the page address.' };
  if (!book.isbn) return { error: 'That ISBN is not valid. Please check the digits on the back cover.' };
  if (!has(genres, book.genre) || !has(languages, book.language)) return { error: 'Please choose a genre and a language.' };
  if (!book.moods.length) return { error: 'Please choose at least one mood.' };
  const same = books.find((b) => b.isbn === book.isbn && b.slug !== editing);
  if (same) return { error: `That ISBN is already used by “${same.title}”.` };

  const before = editing ? books.find((b) => b.slug === editing) : null;
  const typed = book.cover;
  if (book.cover !== before?.cover) book.cover = await keepCover(book.cover);
  // A finished draft keeps Claude's look at its cover, if it is still the same picture.
  const draft = !editing && (await getDraft(isbn13(text(f, 'draft', 30)) || '-'));
  if (book.cover && draft?.coverCheck?.cover === typed) book.coverCheck = { ...draft.coverCheck, cover: book.cover };
  if (draft?.work && draft.isbn === book.isbn) book.work = draft.work; // Open Library's id for the book, for duplicate checks
  if (editing) {
    if (!(await update('books', editing, book))) return { error: 'That book no longer exists.' };
    if (before?.cover !== book.cover) await dropCover(before?.cover);
  } else {
    const slug = slugify(text(f, 'slug', 100) || book.title);
    if (!slug || RESERVED.includes(slug)) return { error: 'Please fill in the page address in English letters, such as “godaan”.' };
    try { await create('books', slug, { slug, ...book, color: COLORS[books.length % COLORS.length] }); } catch (err) {
      if (book.cover !== text(f, 'cover', 300)) await dropCover(book.cover); // the copy made above
      if (taken(err)) return { error: `The page address “${slug}” is already used. Please enter a different one.` };
      throw err;
    }
    await remove('drafts', book.isbn); // a finished draft becomes this book
  }
  updateTag(CATALOGUE_TAG);
  redirect('/admin/books?saved=1');
}

export async function deleteBook(f) {
  await requireAdmin();
  const slug = text(f, 'id', 100);
  const uses = (items) => items.some(([s]) => s === slug);
  const list = (await getCatalogue()).lists.find((l) => uses(l.items));
  if (list) return { error: `This book is in the list “${list.title}”. Take it out of the list first.` };
  const issue = (await getIssues()).find((i) => uses(i.picks));
  if (issue) return { error: `This book is in newsletter issue ${issue.number}, so it can’t be deleted.` };
  const book = (await getCatalogue()).books.find((b) => b.slug === slug);
  await remove('books', slug);
  await dropCover(book?.cover);
  await rememberRemoved(book); // so the book engine never adds it again
  updateTag(CATALOGUE_TAG);
  redirect('/admin/books?deleted=1');
}

// Reads the repeated "book" and "note" fields into [[slug, note], …], or returns an error.
async function readRows(f, min, max) {
  const { books } = await getCatalogue();
  const notes = f.getAll('note').map((n) => String(n).trim().slice(0, 400));
  const items = f.getAll('book').map((s, i) => [String(s), notes[i] ?? '']);
  if (items.length < min || items.length > max) return { error: min === max ? `Please choose ${min} books.` : `Please add between ${min} and ${max} books.` };
  if (items.some(([s, n]) => !n || !has(books, s))) return { error: 'Please choose a book and write a line for every row.' };
  if (new Set(items.map(([s]) => s)).size !== items.length) return { error: 'The same book is there twice.' };
  return { items };
}

export async function saveList(f) {
  await requireAdmin();
  const editing = text(f, 'editing', 100);
  const classLevel = classes.find((c) => String(c) === f.get('classLevel')) ?? null;
  const list = { title: text(f, 'title', 120), tag: text(f, 'tag', 40), intro: text(f, 'intro', 300), classLevel, audience: classLevel ? 'class' : 'general' };
  if (!list.title || !list.tag || !list.intro) return { error: 'Please fill in the title, label and introduction.' };
  const { error, items } = await readRows(f, 1, 50);
  if (error) return { error };
  list.items = items;
  if (editing) {
    if (!(await update('lists', editing, list))) return { error: 'That list no longer exists.' };
  } else {
    const slug = slugify(list.title);
    if (!slug || slug === 'new') return { error: 'Please use a longer title with some English letters. It makes the page address.' };
    try { await create('lists', slug, { slug, ...list }); } catch (err) {
      if (taken(err)) return { error: 'There is already a list with that title.' };
      throw err;
    }
  }
  updateTag(CATALOGUE_TAG);
  redirect('/admin/lists?saved=1');
}

export async function deleteList(f) {
  await requireAdmin();
  await remove('lists', text(f, 'id', 100));
  updateTag(CATALOGUE_TAG);
  redirect('/admin/lists?deleted=1');
}

const KINDS = ['genre', 'mood', 'language'];

export async function addCategory(f) {
  await requireAdmin();
  const kind = text(f, 'kind', 20);
  const name = text(f, 'name', 40);
  const slug = slugify(text(f, 'slug', 40) || name);
  const code = text(f, 'code', 3).toLowerCase();
  if (!KINDS.includes(kind) || !name) return { error: 'Please enter a name.' };
  if (!slug) return { error: 'Please use English letters. The name makes the page address.' };
  if (kind === 'language' && !/^[a-z]{2,3}$/.test(code)) return { error: 'Please enter the language code, such as “gu” for Gujarati.' };
  try { await create('tags', `${kind}:${slug}`, { kind, slug, ...(kind === 'language' && { code }), name }); } catch (err) {
    if (taken(err)) return { error: 'That one already exists.' };
    throw err;
  }
  updateTag(CATALOGUE_TAG);
  redirect('/admin/categories?saved=1');
}

export async function deleteCategory(f) {
  await requireAdmin();
  const [kind, slug] = text(f, 'id', 80).split(':');
  if (!KINDS.includes(kind)) return { error: 'Not found.' };
  const n = (await getCatalogue()).books.filter((b) => inTag(b, kind, slug)).length;
  if (n) return { error: `Books using this: ${n}. Change them first.` };
  await remove('tags', `${kind}:${slug}`);
  updateTag(CATALOGUE_TAG);
  redirect('/admin/categories?deleted=1');
}

export async function saveIssue(f) {
  await requireAdmin();
  const issues = await getIssues();
  const editing = Number(f.get('editing')) || 0;
  const number = editing || (issues.at(-1)?.number ?? 0) + 1;
  const issue = {
    number, date: text(f, 'date', 10), subject: text(f, 'subject', 120), preview: text(f, 'preview', 200), title: text(f, 'title', 120), intro: text(f, 'intro', 800),
    author: { name: text(f, 'authorName', 120), note: text(f, 'authorNote', 800) },
  };
  if (!issue.subject || !issue.preview || !issue.title || !issue.intro || !issue.author.note) return { error: 'Please fill in every field.' };
  const day = /^\d{4}-\d\d-\d\d$/.test(issue.date) ? new Date(issue.date) : null;
  if (!day || Number.isNaN(+day) || day.getUTCDay() !== 5) return { error: 'Please choose a Friday.' };
  // Readers are tracked by the newest issue they had, so issues must go out in number order.
  const clash = issues.find((i) => (i.number < number && i.date >= issue.date) || (i.number > number && i.date <= issue.date));
  if (clash) return { error: `Issue ${clash.number} is dated ${clash.date}. Issues must be dated in order.` };
  if (!authorsOf((await getCatalogue()).books).some((a) => a.name === issue.author.name)) return { error: 'Please choose an author.' };
  const { error, items } = await readRows(f, 5, 5);
  if (error) return { error };
  issue.picks = items;
  if (editing) {
    if (!(await update('issues', number, issue))) return { error: 'That issue no longer exists.' };
  } else {
    try { await create('issues', number, issue); } catch (err) {
      if (taken(err)) return { error: 'Another issue was just added. Please try again.' };
      throw err;
    }
  }
  redirect('/admin/issues?saved=1');
}

export async function deleteIssue(f) {
  await requireAdmin();
  const n = Number(f.get('id'));
  if (n !== (await getIssues()).at(-1)?.number) return { error: 'Only the newest issue can be deleted.' };
  if (await countSent(n)) return { error: 'This issue has been sent, so it can’t be deleted.' };
  await remove('issues', n);
  redirect('/admin/issues?deleted=1');
}

export async function emailPreview(f) {
  await requireAdmin();
  if (!process.env.NEWSLETTER_SECRET) return { error: 'The newsletter is not set up here.' };
  const issue = (await getIssues()).find((i) => i.number === Number(f.get('id')));
  if (!issue) return { error: 'That issue no longer exists.' };
  return (await sendPreview(issue, `newsletter-preview/${randomUUID()}`)) ? { ok: 'Sent. Check your inbox.' } : { error: 'The preview could not be sent. Please try again later.' };
}

// The book engine (see lib/engine-core.js).
export async function runEngineNow() {
  await requireAdmin();
  if (!engineReady()) return { error: 'The database is not set up.' };
  let run;
  try { run = await runBookEngine({ trigger: 'manual', refresh: () => updateTag(CATALOGUE_TAG) }); } catch (err) {
    console.error('Engine run failed:', err?.name, err?.message);
    return { error: 'The engine stopped with an error. Please try again in a few minutes.' };
  }
  revalidatePath('/admin/engine');
  return run.skipped ? { error: run.note } : { ok: describeRun(run) };
}

export async function saveEngine(f) {
  await requireAdmin();
  const num = (key, max) => { const n = Math.round(Number(f.get(key))); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
  const perWeek = num('perWeek', 30);
  const perDay = num('perDay', 100);
  const goal = num('goal', 20000);
  if (perWeek === null) return { error: 'Please choose between 0 and 30 books a week.' };
  if (perDay === null) return { error: 'Please choose between 0 and 100 books a day.' };
  if (goal === null) return { error: 'Please choose a number of books up to 20,000.' };
  const autoPublish = f.get('autoPublish') === 'on';
  await saveEngineSettings({ perWeek, perDay, goal, autoPublish });
  revalidatePath('/admin/engine');
  const { books } = await getCatalogue();
  const how = autoPublish ? '' : ', as drafts for you to publish';
  if (perDay && goal > books.length) return { ok: `Saved. The engine adds up to ${perDay} books a day${how} until the site has ${goal}, then ${perWeek} a week.` };
  return { ok: perWeek ? `Saved. The engine adds up to ${perWeek} book${perWeek === 1 ? '' : 's'} a week${how}.` : 'Saved. The engine is paused.' };
}

const WISH_MAX = 300;

export async function addWishes(f) {
  await requireAdmin();
  const cat = await getCatalogue();
  const wanted = parseTitles(String(f.get('titles') ?? '').slice(0, 60000), cat.languages);
  if (!wanted.length) return { error: 'Please paste at least one line, such as “Raag Darbari — Shrilal Shukla”.' };
  if (wanted.length > WISH_MAX) return { error: `That is ${wanted.length} lines. Please add up to ${WISH_MAX} at a time.` };
  const noAuthor = wanted.filter((w) => !w.author);
  if (noAuthor.length) return { error: `Please add the author after a dash, such as “Godaan — Premchand”, on these lines:\n${noAuthor.map((w) => w.line).slice(0, 10).join('\n')}` };
  const waiting = await getWishlist();
  const onSite = wanted.filter((w) => cat.books.some((b) => sameBook(w, b)));
  const fresh = [];
  for (const w of wanted) if (!onSite.includes(w) && !waiting.concat(fresh).some((x) => sameBook(w, x))) fresh.push(w);
  if (fresh.length) await addToWishlist(fresh);
  revalidatePath('/admin/engine');
  const lines = [`Added ${fresh.length} book${fresh.length === 1 ? '' : 's'} to the wishlist.`];
  if (onSite.length) lines.push(`Already on the site: ${named(onSite)}.`);
  const again = wanted.length - fresh.length - onSite.length;
  if (again) lines.push(`${again} already on the wishlist.`);
  return { ok: lines.join('\n') };
}

export async function removeWish(f) {
  await requireAdmin();
  await removeFromWishlist(text(f, 'id', 60));
  redirect('/admin/engine');
}

export async function undoEngineRun(f) {
  await requireAdmin();
  const [{ lists }, issues] = await Promise.all([getCatalogue(), getIssues()]);
  const inUse = (slug) => lists.some((l) => l.items.some(([s]) => s === slug)) || issues.some((i) => i.picks.some(([s]) => s === slug));
  const r = await undoRun(text(f, 'id', 60), { refresh: () => updateTag(CATALOGUE_TAG), inUse });
  if (!r) return { error: 'That run was already undone.' };
  revalidatePath('/admin/engine');
  const lines = [`Took ${r.removed.length} book${r.removed.length === 1 ? '' : 's'} off the site${r.removed.length ? `: ${r.removed.join('; ')}` : ''}. The engine won’t add them again.`];
  if (r.kept.length) lines.push(`Kept, because they are in a list or a newsletter issue: ${r.kept.join('; ')}.`);
  return { ok: lines.join('\n') };
}
