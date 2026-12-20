import { languages } from '@/lib/data';
import TagPage from '@/components/TagPage';
export function generateStaticParams() { return languages.map((m) => ({ slug: m.slug })); }
export default async function Page({ params }) { return <TagPage kind="language" label="Language" options={languages} slug={(await params).slug} />; }
