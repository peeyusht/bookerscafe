import { moods } from '@/lib/data';
import TagPage from '@/components/TagPage';
export function generateStaticParams() { return moods.map((m) => ({ slug: m.slug })); }
export default async function Page({ params }) { const { slug } = await params; return <TagPage kind="mood" label="Mood" options={moods} slug={slug} />; }
