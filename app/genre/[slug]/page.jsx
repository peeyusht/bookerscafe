import { genres } from '@/lib/data';
import TagPage from '@/components/TagPage';
export function generateStaticParams() { return genres.map((m) => ({ slug: m.slug })); }
export default async function Page({ params }) { return <TagPage kind="genre" label="Genre" options={genres} slug={(await params).slug} />; }
