import { getCatalogue } from '@/lib/catalogue';
import { hasBooks } from '@/lib/data';
import TagPage from '@/components/TagPage';
export async function generateStaticParams() { return (await getCatalogue()).genres.map((m) => ({ slug: m.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { books, genres } = await getCatalogue();
  const o = genres.find((x) => x.slug === slug);
  return o ? { title: `${o.name} books`, description: `Hand-picked ${o.name.toLowerCase()} books, with buy links to Amazon and Flipkart.`, ...(!hasBooks(books, 'genre', slug) && { robots: { index: false } }) } : {};
}
export default async function Page({ params }) { const { slug } = await params; const { books, genres } = await getCatalogue(); return <TagPage books={books} kind="genre" label="Genre" options={genres} slug={slug} />; }
