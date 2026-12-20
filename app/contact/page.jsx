import { PageHead } from '@/components/ui';
import { EnquiryForm } from '@/components/forms';
export const metadata = { title: 'Contact' };
export default function Contact() {
  const email = process.env.CONTACT_EMAIL;
  return (<><PageHead eyebrow="Contact" title="Get in touch" lead="Enquiries from publishers, authors, schools and brands." />
    <section className="wrap stack" style={{ gap: 32, paddingBottom: 72 }}>
      <p className="notice" style={{ maxWidth: 640, margin: 0 }}>{email
        ? <>For general questions and book suggestions, email <a href={`mailto:${email}`}>{email}</a>.</>
        : 'We can’t take general questions and book suggestions here yet. This form is for business enquiries.'}</p>
      <EnquiryForm types={[['publisher', 'Publisher or author'], ['school', 'School'], ['brand', 'Brand or sponsor']]} />
      <div className="card" style={{ maxWidth: 640 }}>
        <h2 style={{ fontSize: 20 }}>Grievance officer</h2>
        <p style={{ margin: 0 }}>[NAME], [EMAIL ADDRESS], [POSTAL ADDRESS]. We reply to privacy requests within the time the DPDP Act requires.</p>
      </div>
    </section></>);
}
