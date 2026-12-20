import { NewsletterSoon, PageHead } from '@/components/ui';
import { NewsletterForm } from '@/components/forms';
import { interests } from '@/lib/data';
import { newsletterReady } from '@/lib/subscribers';
export const metadata = { title: 'Newsletter', description: 'Five books, every Friday. One theme, five picks and one Indian author to discover.' };
export default function Newsletter() {
  return (<>
    <PageHead eyebrow="Newsletter" title="Five books, every Friday" lead="One theme, five hand-picked books and one Indian author to discover. Free, and easy to unsubscribe." />
    <section className="wrap" style={{ paddingBottom: 72, display: 'flex', flexWrap: 'wrap', gap: 48 }}>
      <div style={{ flex: '1 1 480px' }}>{newsletterReady() ? <NewsletterForm interests={interests} /> : <NewsletterSoon />}</div>
      <div className="card" style={{ flex: '1 1 300px' }}>
        <h2 style={{ fontSize: 22 }}>What you’ll get</h2>
        <ul style={{ margin: 0, paddingLeft: 20 }}><li>A theme each week, like “books that feel like monsoon”</li><li>Five picks with a line on why</li><li>One Indian author worth knowing</li><li>No spam, and one click to leave</li></ul>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>Past issues will appear here once the first one is sent.</p>
      </div>
    </section>
  </>);
}
