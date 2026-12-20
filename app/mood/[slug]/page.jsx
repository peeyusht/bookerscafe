import { moods, hasBooks } from '@/lib/data';
import TagPage from '@/components/TagPage';
export function generateStaticParams() { return moods.map((m) => ({ slug: m.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const o = moods.find((x) => x.slug === slug);
  return o ? { title: `${o.name} books`, description: `Hand-picked ${o.name.toLowerCase()} books, with buy links to Amazon and Flipkart.`, ...(!hasBooks('mood', slug) && { robots: { index: false } }) } : {};
}
export default async function Page({ params }) { const { slug } = await params; return <TagPage kind="mood" label="Mood" options={moods} slug={slug} />; }
