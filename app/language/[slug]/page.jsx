import { languages, hasBooks } from '@/lib/data';
import TagPage from '@/components/TagPage';
export function generateStaticParams() { return languages.map((m) => ({ slug: m.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const o = languages.find((x) => x.slug === slug);
  return o ? { title: `${o.name} books`, description: `Hand-picked books in ${o.name}, with buy links to Amazon and Flipkart.`, ...(!hasBooks('language', slug) && { robots: { index: false } }) } : {};
}
export default async function Page({ params }) { const { slug } = await params; return <TagPage kind="language" label="Language" options={languages} slug={slug} />; }
