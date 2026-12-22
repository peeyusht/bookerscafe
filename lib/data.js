// Newsletter interests a subscriber can pick.
export const interests = ['Indian fiction', 'Thrillers', 'Classics', 'Non-fiction', 'Science', 'Mythology', 'Hindi books', 'For my child'];

export const classes = [6, 7, 8, 9, 10, 11, 12];
export const COLORS = ['#0F75BC', '#0060AF', '#0B4F80', '#0A2F4F'];
// Placeholder covers (books without a photo) use the brand's colours, picked from the slug so a book keeps its colour.
// Each comes with a text colour that passes contrast on it: white on the blues, ink on orange and green.
// Books saved earlier still carry an older colour in the database; this ignores it.
const COVERS = [['#0060AF', '#fff'], ['#F7941E', '#3A3A3C'], ['#39B54A', '#3A3A3C'], ['#0A2F4F', '#fff'], ['#0F75BC', '#fff'], ['#FCB040', '#3A3A3C']];
// FNV-1a hash of the slug: spreads books evenly over the colours.
const pickOf = (book, n) => { let h = 2166136261; for (const c of book.slug) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h % n; };
export const coverStyle = (book) => { const [background, color] = COVERS[pickOf(book, COVERS.length)]; return { background, color }; };
export const coverColor = (book) => coverStyle(book).background;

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
