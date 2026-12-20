import { PageHead } from '@/components/ui';
import { TokenAction } from '@/components/forms';
export const metadata = { title: 'Confirm your subscription', robots: { index: false }, referrer: 'no-referrer' };
// Confirming needs a click: mail scanners open links, and must not subscribe people.
export default async function Confirm({ searchParams }) {
  const { t } = await searchParams;
  return (<><PageHead eyebrow="Newsletter" title="Confirm your subscription" lead="One click and you’ll get five book picks every Friday." />
    <section className="wrap" style={{ paddingBottom: 72 }}>
      <TokenAction url="/api/subscribe/confirm" token={String(t || '')} label="Yes, subscribe me" done="You’re in. Your first five books arrive on a Friday." next={['/lists', 'Browse lists']} />
    </section></>);
}
