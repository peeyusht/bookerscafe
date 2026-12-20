// Newsletter interests a subscriber can pick.
export const interests = ['Indian fiction', 'Thrillers', 'Classics', 'Non-fiction', 'Science', 'Mythology', 'Hindi books', 'For my child'];

export const classes = [6, 7, 8, 9, 10, 11, 12];
export const COLORS = ['#1F4D3A', '#2B3A67', '#7A3B2E', '#8A5A12', '#3F5F7F', '#5B3A6B'];

// Books and lists come from getCatalogue() in lib/catalogue.js and are passed in here.
export const inTag = (book, kind, slug) => (kind === 'mood' ? book.moods.includes(slug) : book[kind] === slug);
// Pages with nothing on them yet stay out of search results and the sitemap.
export const hasBooks = (books, kind, slug) => books.some((b) => inTag(b, kind, slug));
export const hasClassList = (lists, n) => lists.some((l) => l.classLevel === n);
export const nameOf = (arr, slug) => arr.find((x) => x.slug === slug)?.name ?? slug;

export function similarBooks(book, books, n = 3) {
  return books
    .filter((b) => b.slug !== book.slug)
    .map((b) => ({ b, score: (b.genre === book.genre ? 2 : 0) + b.moods.filter((m) => book.moods.includes(m)).length }))
    .sort((x, y) => y.score - x.score)
    .slice(0, n)
    .map((x) => x.b);
}

const plain = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const dashes = (s) => s.replace(/^-|-$/g, '');
export const slugify = (s) => dashes(plain(s).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-'));
export const authorSlug = (name) => dashes(plain(name).replace(/[^a-z]+/g, '-'));
export const authorsOf = (books) => [...new Map(books.map((b) => [authorSlug(b.author), { name: b.author, slug: authorSlug(b.author) }])).values()];
