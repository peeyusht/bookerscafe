import { PageHead } from '@/components/ui';
export const metadata = { title: 'Email preferences', robots: { index: false } };
export default function Prefs() {
  return (<><PageHead eyebrow="Newsletter" title="Email preferences" lead="Use the link in any Bookerscafe email to change your interests or unsubscribe. Unsubscribing also removes you from our CRM mailing." />
    <section className="wrap" style={{ paddingBottom: 72 }}><p className="notice" style={{ maxWidth: 640 }}>This page will show your settings once email links are connected.</p></section></>);
}
