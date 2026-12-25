import 'server-only';
import { unstable_cache } from 'next/cache';
import { DB_NAME, db, dbReady } from './db';
import * as seed from './seed';

// Everything on the public pages. Cached until the admin area saves a change and
// refreshes this tag, so pages stay static.
export const CATALOGUE_TAG = 'catalogue';

let seeding;
// Copies the starting content in once. The marker stops deleted items from coming back.
async function ready() {
  const d = db();
  seeding ??= (async () => {
    if (await d.collection('settings').findOne({ _id: 'seeded' })) return;
    const start = Date.now() - 1e6;
    const put = (name, docs) => d.collection(name).bulkWrite(docs.map((doc, i) => ({
      updateOne: { filter: { _id: doc._id }, update: { $setOnInsert: { ...doc, createdAt: new Date(start + i) } }, upsert: true },
    })), { ordered: false }).catch((err) => { if (err.code !== 11000) throw err; }); // another build worker got there first
    const tags = [['genre', seed.genres], ['mood', seed.moods], ['language', seed.languages]];
    await put('books', seed.books.map((b) => ({ _id: b.slug, ...b })));
    await put('lists', seed.lists.map((l) => ({ _id: l.slug, ...l })));
    await put('tags', tags.flatMap(([kind, all]) => all.map((t) => ({ _id: `${kind}:${t.slug}`, kind, ...t }))));
    await put('issues', seed.issues.map((i) => ({ _id: i.number, ...i })));
    await d.collection('settings').updateOne({ _id: 'seeded' }, { $set: { at: new Date() } }, { upsert: true });
  })();
  try { await seeding; } catch (err) { seeding = undefined; throw err; } // try again on the next request
  return d;
}

const all = (d, name) => d.collection(name).find({}, { projection: { _id: 0, createdAt: 0 } }).sort({ createdAt: 1, slug: 1 }).toArray();

async function load() {
  const d = await ready();
  const [books, lists, tags] = await Promise.all([all(d, 'books'), all(d, 'lists'), all(d, 'tags')]);
  const of = (kind) => tags.filter((t) => t.kind === kind).map(({ kind: _, ...t }) => t);
  return { books, lists, genres: of('genre'), moods: of('mood'), languages: of('language') };
}

// The deployment id makes each build read the database afresh, not an older build's copy.
const cached = unstable_cache(load, ['catalogue', DB_NAME, process.env.VERCEL_DEPLOYMENT_ID ?? 'local'], { tags: [CATALOGUE_TAG] });
export async function getCatalogue() {
  if (dbReady()) return cached();
  const { books, lists, genres, moods, languages } = seed;
  return { books, lists, genres, moods, languages };
}

// The catalogue straight from the database, for the book engine, which must not work from an older copy.
export async function getCatalogueFresh() {
  return dbReady() ? load() : getCatalogue();
}

// Another collection, such as the book engine's settings, wishlist and runs.
export async function collection(name) {
  return (await ready()).collection(name);
}

// Newsletter issues, oldest first. Not cached: only the editor's pages and sending use them.
export async function getIssues() {
  if (!dbReady()) return [...seed.issues];
  return (await ready()).collection('issues').find({}, { projection: { _id: 0, createdAt: 0 } }).sort({ number: 1 }).toArray();
}

// Admin writes. create() fails with code 11000 if the id is taken.
export async function create(name, id, doc) {
  await (await ready()).collection(name).insertOne({ _id: id, ...doc, createdAt: new Date() });
}
export async function update(name, id, doc) {
  return (await (await ready()).collection(name).updateOne({ _id: id }, { $set: doc })).matchedCount > 0;
}
export async function remove(name, id) {
  await (await ready()).collection(name).deleteOne({ _id: id });
}

// Drafts: books imported from ISBNs and not finished yet. Kept apart from books, so they never reach public pages.
const drafts = async () => (await ready()).collection('drafts');
export async function getDrafts() {
  if (!dbReady()) return [];
  return (await drafts()).find({}, { projection: { _id: 0 } }).sort({ createdAt: 1 }).toArray();
}
export async function getDraft(isbn) {
  if (!dbReady()) return null;
  return (await drafts()).findOne({ _id: isbn }, { projection: { _id: 0 } });
}
// Adds drafts keyed by ISBN; ones that already exist are left as they are.
export async function addDrafts(docs) {
  if (!docs.length) return;
  const now = Date.now();
  await (await drafts()).insertMany(docs.map((d, i) => ({ _id: d.isbn, ...d, createdAt: new Date(now + i) })), { ordered: false }).catch((err) => {
    if (!(err.code === 11000 || err.writeErrors?.every((e) => e.code === 11000))) throw err;
  });
}
