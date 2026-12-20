import { PageHead } from '@/components/ui';
export const metadata = { title: 'Terms of use' };
export default function Terms() {
  return (<><PageHead eyebrow="Legal" title="Terms of use" />
    <section className="wrap prose" style={{ paddingBottom: 72 }}>
      <p className="notice">Draft for review by a lawyer before launch.</p>
      <h2>Using the site</h2><p>Bookerscafe recommends books and links to shops. We do not sell books ourselves; purchases are made with the retailer on its terms.</p>
      <h2>Prices and availability</h2><p>Prices and stock are set by the retailer and can change. Check the retailer’s page before you buy.</p>
      <h2>Content</h2><p>Lists, summaries and reasons on this site are ours. Book covers and titles belong to their owners.</p>
      <h2>Contact</h2><p>Questions about these terms: see the Contact page.</p>
    </section></>);
}
