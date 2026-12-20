import { getCatalogue } from '@/lib/catalogue';
import { hasBooks } from '@/lib/data';
import TagPage from '@/components/TagPage';
export async function generateStaticParams() { return (await getCatalogue()).moods.map((m) => ({ slug: m.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { books, moods } = await getCatalogue();
  const o = moods.find((x) => x.slug === slug);
  return o ? { title: `${o.name} books`, description: `Hand-picked ${o.name.toLowerCase()} books, with buy links to Amazon and Flipkart.`, ...(!hasBooks(books, 'mood', slug) && { robots: { index: false } }) } : {};
}
export default async function Page({ params }) { const { slug } = await params; const { books, moods } = await getCatalogue(); return <TagPage books={books} kind="mood" label="Mood" options={moods} slug={slug} />; }
