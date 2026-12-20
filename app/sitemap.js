import { books, lists, moods, languages, genres, authors, classes } from '@/lib/data';
const base = 'https://bookerscafe.com';
export default function sitemap() {
  const paths = ['', '/discover', '/lists', '/quiz', '/students', '/newsletter', '/publishers', '/about', '/contact', '/privacy', '/terms', '/affiliate-disclosure',
    ...books.map((b) => `/book/${b.slug}`), ...lists.map((l) => `/lists/${l.slug}`), ...moods.map((m) => `/mood/${m.slug}`),
    ...languages.map((l) => `/language/${l.slug}`), ...genres.map((g) => `/genre/${g.slug}`), ...authors.map((a) => `/author/${a.slug}`),
    ...classes.map((c) => `/students/class-${c}`)];
  return paths.map((p) => ({ url: base + p }));
}
