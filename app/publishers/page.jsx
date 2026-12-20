import { PageHead } from '@/components/ui';
import { EnquiryForm } from '@/components/forms';
export const metadata = { title: 'For publishers and authors', description: 'Reach readers who are deciding what to read next.' };
const options = [
  ['Featured new release', 'Your book in a clearly labelled slot on relevant list and book pages.'],
  ['Newsletter feature', 'A spot in the Friday email, labelled as sponsored.'],
  ['Author launch package', 'List placement, newsletter feature and a reader Q&A.'],
  ['Schools and reading programmes', 'Class-wise reading lists built with your titles.'],
];
export default function Publishers() {
  return (<>
    <PageHead eyebrow="For publishers and authors" title="Put your book in front of readers deciding what to read next" lead="Bookerscafe readers come to find a book, not to scroll. Every paid placement is labelled, and we only feature books that fit the list." />
    <section className="wrap stack" style={{ gap: 40, paddingBottom: 72 }}>
      <div className="grid">{options.map(([t, d]) => <div key={t} className="card"><h2 style={{ fontSize: 22 }}>{t}</h2><p className="muted" style={{ margin: 0 }}>{d}</p></div>)}</div>
      <div className="stack" style={{ gap: 16 }}>
        <h2 style={{ fontSize: 32 }}>Tell us about your book</h2>
        <EnquiryForm types={[['publisher', 'I’m a publisher or author'], ['school', 'I’m from a school'], ['brand', 'I’m a brand or sponsor']]} />
      </div>
    </section>
  </>);
}
