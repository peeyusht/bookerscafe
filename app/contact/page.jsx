import { PageHead } from '@/components/ui';
import { EnquiryForm } from '@/components/forms';
export const metadata = { title: 'Contact' };
export default function Contact() {
  return (<><PageHead eyebrow="Contact" title="Get in touch" lead="Questions, book suggestions or business enquiries." />
    <section className="wrap stack" style={{ gap: 32, paddingBottom: 72 }}>
      <EnquiryForm types={[['contact', 'General question or suggestion'], ['publisher', 'Publisher or author'], ['school', 'School'], ['brand', 'Brand or sponsor']]} />
      <div className="card" style={{ maxWidth: 640 }}>
        <h2 style={{ fontSize: 20 }}>Grievance officer</h2>
        <p style={{ margin: 0 }}>[NAME], [EMAIL ADDRESS], [POSTAL ADDRESS]. We reply to privacy requests within the time the DPDP Act requires.</p>
      </div>
    </section></>);
}
