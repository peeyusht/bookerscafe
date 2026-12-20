import Link from 'next/link';
import { PageHead } from '@/components/ui';
export const metadata = { title: 'Subscription confirmed', robots: { index: false } };
export default function Confirm() {
  return (<><PageHead eyebrow="Newsletter" title="You’re in" lead="Your first five books arrive on Friday. Until then, here’s where to start." />
    <section className="wrap row" style={{ paddingBottom: 72 }}><Link href="/lists" className="btn btn-green">Browse lists</Link><Link href="/quiz" className="btn btn-line">Take the taste quiz</Link></section></>);
}
