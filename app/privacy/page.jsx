import { PageHead } from '@/components/ui';
export const metadata = { title: 'Privacy policy' };
export default function Privacy() {
  return (<><PageHead eyebrow="Legal" title="Privacy policy" />
    <section className="wrap prose" style={{ paddingBottom: 72 }}>
      <p className="notice">Draft for review. Have a lawyer check this against the Digital Personal Data Protection Act before launch.</p>
      <h2>What we collect</h2><p>Your name, email address and reading interests when you subscribe; the details you enter when you contact us; and the books you save if you create an account.</p>
      <h2>Why</h2><p>To send the newsletter you asked for, to reply to enquiries, and to recommend books.</p>
      <h2>Where it is kept</h2><p>Our website database, our email provider, and our customer relationship system, Anvay, which is run by Pavak Technologies Pvt Ltd.</p>
      <h2>Children</h2><p>The newsletter and accounts are for people aged 18 and over. Parents can add a child profile that holds only class and subjects. We do not track children or show them sponsored content.</p>
      <h2>Your rights</h2><p>You can ask to see, correct or delete your data, or withdraw consent, by writing to our grievance officer listed on the Contact page. Unsubscribing from the newsletter also stops CRM emails.</p>
      <h2>Retention</h2><p>[HOW LONG YOU KEEP DATA]</p>
    </section></>);
}
