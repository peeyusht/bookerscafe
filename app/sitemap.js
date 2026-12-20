import { books, lists, moods, languages, genres, authors, classes, hasBooks, hasClassList } from '@/lib/data';
const base = 'https://bookerscafe.com';
export default function sitemap() {
  const paths = ['', '/discover', '/lists', '/quiz', '/students', '/newsletter', '/publishers', '/about', '/contact', '/privacy', '/terms', '/affiliate-disclosure',
    ...books.map((b) => `/book/${b.slug}`), ...lists.map((l) => `/lists/${l.slug}`), ...moods.filter((m) => hasBooks('mood', m.slug)).map((m) => `/mood/${m.slug}`),
    ...languages.filter((l) => hasBooks('language', l.slug)).map((l) => `/language/${l.slug}`), ...genres.filter((g) => hasBooks('genre', g.slug)).map((g) => `/genre/${g.slug}`), ...authors.map((a) => `/author/${a.slug}`),
    ...classes.filter(hasClassList).map((c) => `/students/class-${c}`)];
  return paths.map((p) => ({ url: base + p }));
}
