import { PageHead } from '@/components/ui';
export const metadata = { title: 'Affiliate disclosure' };
export default function Disclosure() {
  return (<><PageHead eyebrow="Legal" title="How we earn money" />
    <section className="wrap prose" style={{ paddingBottom: 72 }}>
      <p>Bookerscafe takes part in the Amazon Associates programme and the Flipkart affiliate programme. When you buy through a link on this site, we may earn a commission. You pay the same price.</p>
      <p>Publishers and authors can pay for placements. These are always marked “Sponsored”, and we only feature books that fit the list they appear in.</p>
      <p>Commissions never decide which books we recommend in our editorial lists.</p>
    </section></>);
}
