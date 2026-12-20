import { notFound } from 'next/navigation';
import { books } from '@/lib/data';
import { BookGrid, PageHead } from '@/components/ui';

export default function TagPage({ kind, options, slug, label }) {
  const opt = options.find((o) => o.slug === slug);
  if (!opt) notFound();
  const match = books.filter((b) => (kind === 'mood' ? b.moods.includes(slug) : b[kind] === slug));
  return (
    <>
      <PageHead eyebrow={label} title={`${opt.name} books`} lead={`${match.length} hand-picked ${match.length === 1 ? 'book' : 'books'}.`} />
      <section className="wrap" style={{ paddingBottom: 72 }}><BookGrid books={match} /></section>
    </>
  );
}
