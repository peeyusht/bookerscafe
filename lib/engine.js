import 'server-only';
import { randomUUID } from 'node:crypto';
import { addDrafts, collection, getCatalogueFresh, getDrafts, remove } from './catalogue';
import { dropCover, findOtherCovers } from './cover-store.js';
import { dbReady } from './db';
import { ENGINE_DEFAULTS, describeDay, describeRun, runEngine } from './engine-core.js';
import { bestEdition, findAndSuggest, isComplete } from './import';
import { publishBook } from './publish.js';
import { aiReady, checkCover, sameWork, suggestBooks } from './suggest';

// The book engine's data, kept in the database: its settings, the wishlist of titles to add, each
// run's report, and books the editor removed (so the engine never adds them again).
const LOCK_MS = 6 * 60 * 1000; // longer than a run can last
const sorted = (cursor) => cursor.toArray();

export const engineReady = () => dbReady();

export async function getEngineSettings() {
  const s = dbReady() ? await (await collection('settings')).findOne({ _id: 'engine' }, { projection: { _id: 0 } }) : null;
  return { ...ENGINE_DEFAULTS, ...s };
}
export async function saveEngineSettings(s) {
  await (await collection('settings')).updateOne({ _id: 'engine' }, { $set: s }, { upsert: true });
}

export async function getRuns(n = 10) {
  if (!dbReady()) return [];
  return sorted((await collection('engineRuns')).find({}, { projection: { _id: 0 } }).sort({ at: -1 }).limit(n));
}

// Runs since a time, newest first, and the books they added (runs undone excepted).
export async function getRunsSince(since) {
  if (!dbReady()) return [];
  return sorted((await collection('engineRuns')).find({ at: { $gte: since } }, { projection: { _id: 0 } }).sort({ at: -1 }));
}
export async function countAddedSince(since) {
  const [r] = await (await collection('engineRuns')).aggregate([
    { $match: { at: { $gte: since }, undone: { $exists: false } } },
    { $group: { _id: null, n: { $sum: { $size: '$published' } } } },
  ]).toArray();
  return r?.n ?? 0;
}

export async function getWishlist(n = 500) {
  if (!dbReady()) return [];
  return sorted((await collection('wishlist')).find({ status: 'waiting' }).sort({ createdAt: 1 }).limit(n))
    .then((docs) => docs.map(({ _id, ...w }) => ({ id: _id, ...w })));
}
export async function addToWishlist(items) {
  const now = Date.now();
  await (await collection('wishlist')).insertMany(items.map((w, i) => ({ _id: randomUUID(), title: w.title, author: w.author, language: w.language || '', status: 'waiting', tries: 0, createdAt: new Date(now + i) })));
}
export async function removeFromWishlist(id) {
  await (await collection('wishlist')).deleteOne({ _id: id, status: 'waiting' });
}

// Remembers a book the editor took off the site, so the engine leaves it out from now on.
export async function rememberRemoved(book) {
  if (!dbReady() || !book?.title) return;
  await (await collection('removedBooks')).updateOne({ _id: book.isbn || book.slug }, { $set: { title: book.title, author: book.author, work: book.work || '', at: new Date() } }, { upsert: true });
}

// Takes the books a run published off the site again, except books now in a list or a newsletter
// issue. Returns { removed, kept } as lists of titles.
export async function undoRun(id, { refresh, inUse }) {
  const runs = await collection('engineRuns');
  const run = await runs.findOne({ _id: id });
  if (!run || run.undone) return null;
  const books = await collection('books');
  const out = { removed: [], kept: [] };
  for (const p of run.published) {
    const b = await books.findOne({ _id: p.slug });
    if (!b || b.run !== id || inUse(p.slug)) { if (b) out.kept.push(p.title); continue; }
    await remove('books', p.slug);
    await dropCover(b.cover);
    await rememberRemoved(b);
    out.removed.push(p.title);
  }
  await runs.updateOne({ _id: id }, { $set: { undone: new Date(), undoneKept: out.kept } });
  if (out.removed.length) refresh();
  return out;
}

// The real parts the engine works with. `refresh` updates the site's cached catalogue.
function parts(refresh) {
  return {
    newId: () => randomUUID(),
    aiReady,
    async lock() {
      const now = new Date();
      try {
        await (await collection('settings')).updateOne({ _id: 'engineLock', $or: [{ until: { $lt: now } }, { until: { $exists: false } }] }, { $set: { until: new Date(now.getTime() + LOCK_MS) } }, { upsert: true });
        return true;
      } catch (err) {
        if (err.code === 11000) return false; // the lock is held: the upsert tried to add a second one
        throw err;
      }
    },
    async unlock() { await (await collection('settings')).updateOne({ _id: 'engineLock' }, { $set: { until: new Date(0) } }); },
    getSettings: getEngineSettings,
    addedSince: (since) => (dbReady() ? countAddedSince(since) : 0),
    catalogue: getCatalogueFresh,
    drafts: getDrafts,
    removed: async () => sorted((await collection('removedBooks')).find({}, { projection: { _id: 0 } })),
    wishlist: getWishlist,
    async markWish(id, status) {
      const col = await collection('wishlist');
      if (status !== 'failed') return col.updateOne({ _id: id }, { $set: { status, at: new Date() } });
      // A lookup that failed is tried again next time, three times at most.
      const w = await col.findOneAndUpdate({ _id: id }, { $inc: { tries: 1 } }, { returnDocument: 'after' });
      if (w?.tries >= 3) await col.updateOne({ _id: id }, { $set: { status: 'failed', at: new Date() } });
    },
    suggestBooks,
    sameWork,
    bestEdition,
    details: findAndSuggest,
    isComplete,
    checkCover,
    otherCovers: (b) => findOtherCovers(b, 4),
    publish: publishBook,
    addDraft: (doc) => addDrafts([doc]),
    async saveRun(run) { const { id, ...rest } = run; await (await collection('engineRuns')).insertOne({ _id: id, id, ...rest }); },
    refresh,
  };
}

export function runBookEngine({ trigger, refresh }) {
  if (!dbReady()) throw new Error('The database is not set up');
  return runEngine(parts(refresh), { trigger });
}

export { describeDay, describeRun };
