import { notFound } from 'next/navigation';
import { getCatalogue } from '@/lib/catalogue';
import { authorSlug, authorsOf } from '@/lib/data';
import { BookGrid, PageHead } from '@/components/ui';
export async function generateStaticParams() { return authorsOf((await getCatalogue()).books).map((a) => ({ slug: a.slug })); }
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const { books } = await getCatalogue();
  const a = authorsOf(books).find((x) => x.slug === slug);
  return a ? { title: `Books by ${a.name}`, description: `Books by ${a.name} on Bookerscafe, with buy links to Amazon and Flipkart.` } : {};
}
export default async function Page({ params }) {
  const { slug } = await params;
  const { books } = await getCatalogue();
  const a = authorsOf(books).find((x) => x.slug === slug);
  if (!a) notFound();
  const list = books.filter((b) => authorSlug(b.author) === a.slug);
  return (<><PageHead eyebrow="Author" title={a.name} lead={`${list.length} ${list.length === 1 ? 'book' : 'books'} on Bookerscafe.`} />
    <section className="wrap" style={{ paddingBottom: 72 }}><BookGrid books={list} /></section></>);
}
