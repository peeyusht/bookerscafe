import 'server-only';
import { randomUUID } from 'node:crypto';
import { del, put } from '@vercel/blob';
import { findEditions, isbn13, lookupIsbn, mapLimit } from './lookup.js';

// Covers come from Open Library, Google Books or our own Blob store, and nowhere else.
export const COVER = /^https:\/\/(covers\.openlibrary\.org\/b\/id\/\d+-L\.jpg|books\.google\.com\/books\/content\?[\w=&-]+|[a-z0-9]+\.public\.blob\.vercel-storage\.com\/(dev\/)?covers\/[\w-]+\.(jpg|png|webp))$/;
export const OURS = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\//;
export const dropCover = (url) => (OURS.test(url ?? '') ? del(url).catch((err) => console.error('Cover delete failed:', err.name)) : null);

// Pictures are checked by their first bytes, not their name, and kept in our Blob store.
const IMAGE = [['jpg', 'image/jpeg', [0xff, 0xd8, 0xff]], ['png', 'image/png', [0x89, 0x50, 0x4e, 0x47]], ['webp', 'image/webp', [0x52, 0x49, 0x46, 0x46]]];
export const imageKind = (bytes) => {
  const kind = IMAGE.find(([, , magic]) => magic.every((b, i) => bytes[i] === b));
  return kind && (kind[0] !== 'webp' || String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP') ? kind : null;
};
export async function storeImage(bytes, [ext, type]) {
  const folder = process.env.VERCEL_ENV === 'production' ? 'covers' : 'dev/covers';
  return (await put(`${folder}/${randomUUID()}.${ext}`, Buffer.from(bytes), { access: 'public', contentType: type, addRandomSuffix: false, cacheControlMaxAge: 31536000 })).url;
}

// Open Library serves covers slowly from archive.org, so a found cover is copied to our store on saving.
// If that fails, the book keeps the outside address and the page still works.
export async function keepCover(url) {
  if (!url || OURS.test(url)) return url;
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'Bookerscafe/1.0 (+https://www.bookerscafe.com)' }, signal: AbortSignal.timeout(25000) });
    const bytes = new Uint8Array(await res.arrayBuffer());
    const kind = res.ok && bytes.length > 1000 && bytes.length < 3_000_000 && imageKind(bytes);
    return kind ? await storeImage(bytes, kind) : url;
  } catch (err) {
    console.error('Cover copy failed:', err.name);
    return url;
  }
}

// Covers of other editions of the same book: [{ isbn, url }], up to `max`. `code` is the two-letter
// language code of the editions to look at. Throws if the book databases cannot be reached.
export async function findOtherCovers({ title, author, code = 'en', isbn = '', cover = '' }, max = 6) {
  const eds = await findEditions(title, author, code);
  const tries = eds.filter((e) => e.cover && e.isbn !== isbn13(String(isbn))).slice(0, max + 2);
  const found = await mapLimit(tries, 3, (e) => lookupIsbn(e.isbn));
  const seen = new Set([String(cover)]);
  const covers = [];
  tries.forEach((e, i) => {
    const url = found[i].value?.cover;
    if (url && COVER.test(url) && !seen.has(url)) { seen.add(url); covers.push({ isbn: e.isbn, url }); }
  });
  return covers.slice(0, max);
}
