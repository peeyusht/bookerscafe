'use server';
import { randomUUID } from 'node:crypto';
import { updateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { adminReady, endSession, requireAdmin, sendLoginLink, signInWith } from '@/lib/admin';
import { BOT_ERROR, isBot } from '@/lib/bots';
import { CATALOGUE_TAG, addDrafts, create, getCatalogue, getDrafts, getIssues, remove, update } from '@/lib/catalogue';
import { COLORS, authorSlug, authorsOf, classes, inTag, slugify } from '@/lib/data';
import { lookupIsbn, mapLimit } from '@/lib/lookup';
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

// Accepts ISBN-13 or ISBN-10, checks the check digit, and returns ISBN-13.
function isbn13(raw) {
  const s = raw.replace(/[\s-]/g, '').toUpperCase();
  const sum13 = (d) => [...d].reduce((t, c, i) => t + c * (i % 2 ? 3 : 1), 0);
  if (/^97[89]\d{10}$/.test(s)) return sum13(s) % 10 === 0 ? s : null;
  if (!/^\d{9}[\dX]$/.test(s)) return null;
  if ([...s].reduce((t, c, i) => t + (c === 'X' ? 10 : +c) * (10 - i), 0) % 11) return null;
  const d = `978${s.slice(0, 9)}`;
  return d + ((10 - (sum13(d) % 10)) % 10);
}

// These addresses are admin pages, so no book can use them.
const RESERVED = ['new', 'import'];

// Called by the Look up button with the typed ISBN. Fills the form; saves nothing.
export async function lookupBook(raw) {
  await requireAdmin();
  const isbn = isbn13(String(raw ?? '').slice(0, 30));
  if (!isbn) return { error: 'That ISBN is not valid. Please check the digits on the back cover.' };
  const { books, languages } = await getCatalogue();
  const same = books.find((b) => b.isbn === isbn);
  if (same) return { error: `That ISBN is already used by “${same.title}”.` };
  let found;
  try { found = await lookupIsbn(isbn); } catch { return { error: 'The book databases could not be reached. Please try again in a minute, or type the details.' }; }
  if (!found) return { error: 'No record found for this ISBN. Please type the details yourself.' };
  return { isbn, book: { ...found, language: languages.find((l) => l.code === found.language)?.slug ?? '' }, languageCode: found.language };
}

const IMPORT_MAX = 100;

// Looks up a pasted list of ISBNs and keeps each one as a draft to finish later.
export async function importIsbns(f) {
  await requireAdmin();
  const tokens = String(f.get('isbns') ?? '').slice(0, 100000).split(/[\s,;|"']+/).filter((t) => t.replace(/\D/g, '').length >= 9);
  const valid = [...new Set(tokens.map(isbn13).filter(Boolean))];
  const invalid = tokens.filter((t) => !isbn13(t));
  if (!valid.length) return { error: invalid.length ? `None of these are valid ISBNs: ${invalid.slice(0, 10).join(', ')}` : 'Please paste at least one ISBN.' };
  if (valid.length > IMPORT_MAX) return { error: `That is ${valid.length} ISBNs. Please import up to ${IMPORT_MAX} at a time.` };

  const { books, languages } = await getCatalogue();
  const onSite = new Set(books.map((b) => b.isbn));
  const drafted = new Set((await getDrafts()).map((d) => d.isbn));
  const fresh = valid.filter((i) => !onSite.has(i) && !drafted.has(i));
  const results = await mapLimit(fresh, 2, lookupIsbn); // gentle on the free databases
  const docs = [];
  const failed = [];
  results.forEach((r, i) => {
    const isbn = fresh[i];
    if (r.error) return failed.push(isbn);
    const b = r.value;
    docs.push(b
      ? { isbn, found: true, title: b.title, author: b.author, language: languages.find((l) => l.code === b.language)?.slug ?? '', languageCode: b.language, publisher: b.publisher, year: b.year, source: b.source }
      : { isbn, found: false, title: '', author: '', language: '' });
  });
  await addDrafts(docs);

  const n = docs.filter((d) => d.found).length;
  const lines = [`Added ${docs.length} draft${docs.length === 1 ? '' : 's'}: ${n} found, ${docs.length - n} not found (type those details yourself).`];
  const skipped = (label, list) => list.length && lines.push(`${label}: ${list.length}${list.length <= 10 ? ` (${list.join(', ')})` : ''}.`);
  skipped('Already on the site', valid.filter((i) => onSite.has(i)));
  skipped('Already in drafts', valid.filter((i) => drafted.has(i)));
  skipped('Could not be checked, so not added; please try them again later', failed);
  skipped('Not valid ISBNs, skipped', invalid);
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
    language: text(f, 'language', 60), genre: text(f, 'genre', 60), moods: f.getAll('moods').map(String).filter((m) => has(moods, m)), summary: text(f, 'summary', 600),
  };
  if (!book.title || !book.author || !book.summary) return { error: 'Please fill in the title, author and summary.' };
  if (!authorSlug(book.author)) return { error: 'Please write the author’s name in English letters. It is used in the page address.' };
  if (!book.isbn) return { error: 'That ISBN is not valid. Please check the digits on the back cover.' };
  if (!has(genres, book.genre) || !has(languages, book.language)) return { error: 'Please choose a genre and a language.' };
  if (!book.moods.length) return { error: 'Please choose at least one mood.' };
  const same = books.find((b) => b.isbn === book.isbn && b.slug !== editing);
  if (same) return { error: `That ISBN is already used by “${same.title}”.` };

  if (editing) {
    if (!(await update('books', editing, book))) return { error: 'That book no longer exists.' };
  } else {
    const slug = slugify(text(f, 'slug', 100) || book.title);
    if (!slug || RESERVED.includes(slug)) return { error: 'Please fill in the page address in English letters, such as “godaan”.' };
    try { await create('books', slug, { slug, ...book, color: COLORS[books.length % COLORS.length] }); } catch (err) {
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
  await remove('books', slug);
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
