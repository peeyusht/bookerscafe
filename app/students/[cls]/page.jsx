import Link from 'next/link';
import { notFound } from 'next/navigation';
import { classes, lists } from '@/lib/data';
import { ListCard, PageHead } from '@/components/ui';
export function generateStaticParams() { return classes.map((c) => ({ cls: `class-${c}` })); }
export async function generateMetadata({ params }) {
  const { cls } = await params;
  const n = Number(String(cls).replace('class-', ''));
  return classes.includes(n) ? { title: `Class ${n} reading`, description: `Reading lists for Class ${n} students and their parents.` } : {};
}
export default async function ClassPage({ params }) {
  const { cls } = await params;
  const n = Number(String(cls).replace('class-', ''));
  if (!classes.includes(n)) notFound();
  const mine = lists.filter((l) => l.classLevel === n);
  return (<>
    <PageHead eyebrow="For students and parents" title={`Class ${n} reading`} lead="Books by subject that make the syllabus come alive." />
    <section className="wrap stack" style={{ gap: 28, paddingBottom: 72 }}>
      <div className="classgrid" style={{ maxWidth: 640 }}>{classes.map((c) => <Link key={c} href={`/students/class-${c}`} className={c === n ? 'on' : ''}>Class {c}</Link>)}</div>
      {mine.length ? <div className="grid">{mine.map((l, i) => <ListCard key={l.slug} list={l} i={i} />)}</div>
        : <p className="notice">Lists for Class {n} are being curated. Until then, <Link href="/lists">browse all lists</Link>.</p>}
    </section>
  </>);
}
