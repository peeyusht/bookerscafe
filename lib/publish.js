import 'server-only';
import { create } from './catalogue';
import { COVER, dropCover, keepCover } from './cover-store.js';
import { COLORS, slugify } from './data';

// Page addresses the admin area uses itself, so no book can take them.
export const RESERVED = ['new', 'import'];

// Puts a finished draft on the site, copying its cover to our store. `index` picks the colour, and
// `extra` adds fields such as the engine run that published it. Returns { result: 'added', slug },
// or { result: 'slug' } when the page address is taken. Throws if the database fails.
export async function publishBook(d, index, extra = {}) {
  const slug = slugify(d.title);
  if (!slug || RESERVED.includes(slug)) return { result: 'slug' };
  const cover = d.cover && COVER.test(d.cover) ? await keepCover(d.cover) : '';
  const book = { title: d.title, author: d.author, isbn: d.isbn, language: d.language, genre: d.genre, moods: d.moods, summary: d.summary.slice(0, 600), cover };
  if (d.work) book.work = d.work;
  if (cover && d.coverCheck?.cover === d.cover) book.coverCheck = { ...d.coverCheck, cover }; // the same picture, copied
  try {
    await create('books', slug, { slug, ...book, ...extra, color: COLORS[index % COLORS.length] });
  } catch (err) {
    await dropCover(cover !== d.cover ? cover : '');
    if (err.code === 11000) return { result: 'slug' };
    throw err;
  }
  return { result: 'added', slug, cover };
}
