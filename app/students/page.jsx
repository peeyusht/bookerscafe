import Link from 'next/link';
import { getCatalogue } from '@/lib/catalogue';
import { classes } from '@/lib/data';
import { ListCard, PageHead } from '@/components/ui';
export const metadata = { title: 'Reading for students', description: 'Reading lists by class and subject, for students and parents.' };
export default async function Students() {
  const { lists } = await getCatalogue();
  const classLists = lists.filter((l) => l.audience === 'class');
  return (<>
    <PageHead eyebrow="For students and parents" title="Reading lists for every class" lead="Books that go beyond the textbook, picked by subject. Parents set up profiles; we never track children." />
    <section className="wrap stack" style={{ gap: 32, paddingBottom: 72 }}>
      <div className="classgrid" style={{ maxWidth: 640 }}>{classes.map((c) => <Link key={c} href={`/students/class-${c}`}>Class {c}</Link>)}</div>
      <div className="card" style={{ maxWidth: 760, background: 'var(--surface-100)' }}>
        <h2 style={{ fontSize: 24 }}>How it works for parents</h2>
        <ol style={{ margin: 0, paddingLeft: 20 }}><li>Pick your child’s class.</li><li>Choose a subject list or a “just for fun” list.</li><li>Buy the book, or borrow it from your school library.</li></ol>
        <a href="https://betazai.com" style={{ fontWeight: 600 }}>Practise the same topics on Betazai →</a>
      </div>
      <h2 style={{ fontSize: 32 }}>Class lists</h2>
      <div className="grid">{classLists.map((l, i) => <ListCard key={l.slug} list={l} i={i} />)}</div>
    </section>
  </>);
}
