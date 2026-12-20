import { getCatalogue } from '@/lib/catalogue';
import { hasBooks } from '@/lib/data';
import TagPage from '@/components/TagPage';
export async function generateStaticParams() { return (await getCatalogue()).languages.map((m) => ({ slug: m.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { books, languages } = await getCatalogue();
  const o = languages.find((x) => x.slug === slug);
  return o ? { title: `${o.name} books`, description: `Hand-picked books in ${o.name}, with buy links to Amazon and Flipkart.`, ...(!hasBooks(books, 'language', slug) && { robots: { index: false } }) } : {};
}
export default async function Page({ params }) { const { slug } = await params; const { books, languages } = await getCatalogue(); return <TagPage books={books} kind="language" label="Language" options={languages} slug={slug} />; }
