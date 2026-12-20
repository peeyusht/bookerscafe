import { genres } from '@/lib/data';
import TagPage from '@/components/TagPage';
export function generateStaticParams() { return genres.map((m) => ({ slug: m.slug })); }
export default async function Page({ params }) { const { slug } = await params; return <TagPage kind="genre" label="Genre" options={genres} slug={slug} />; }
