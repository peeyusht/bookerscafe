import { lists } from '@/lib/data';
import { ListCard, PageHead } from '@/components/ui';
export const metadata = { title: 'Reading lists' };
export default function Lists() {
  return (<><PageHead eyebrow="Lists" title="Lists worth reading" lead="Hand-made lists, each with a reason for every book." />
    <section className="wrap" style={{ paddingBottom: 72 }}><div className="grid">{lists.map((l, i) => <ListCard key={l.slug} list={l} i={i} />)}</div></section></>);
}
