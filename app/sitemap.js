import { getCatalogue } from '@/lib/catalogue';
import { authorsOf, classes, hasBooks, hasClassList } from '@/lib/data';
const base = 'https://www.bookerscafe.com';
export default async function sitemap() {
  const { books, lists, moods, languages, genres } = await getCatalogue();
  const paths = ['', '/discover', '/lists', '/quiz', '/students', '/newsletter', '/publishers', '/about', '/contact', '/privacy', '/terms', '/affiliate-disclosure',
    ...books.map((b) => `/book/${b.slug}`), ...lists.map((l) => `/lists/${l.slug}`), ...moods.filter((m) => hasBooks(books, 'mood', m.slug)).map((m) => `/mood/${m.slug}`),
    ...languages.filter((l) => hasBooks(books, 'language', l.slug)).map((l) => `/language/${l.slug}`), ...genres.filter((g) => hasBooks(books, 'genre', g.slug)).map((g) => `/genre/${g.slug}`), ...authorsOf(books).map((a) => `/author/${a.slug}`),
    ...classes.filter((c) => hasClassList(lists, c)).map((c) => `/students/class-${c}`)];
  return paths.map((p) => ({ url: base + p }));
}
