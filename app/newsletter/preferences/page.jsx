import { PageHead } from '@/components/ui';
import { TokenAction } from '@/components/forms';
export const metadata = { title: 'Unsubscribe', robots: { index: false }, referrer: 'no-referrer' };
export default async function Prefs({ searchParams }) {
  const { t } = await searchParams;
  return (<><PageHead eyebrow="Newsletter" title="Unsubscribe" lead="Stop getting the Friday newsletter. You can sign up again at any time." />
    <section className="wrap" style={{ paddingBottom: 72 }}>
      <TokenAction url="/api/unsubscribe" token={String(t || '')} label="Unsubscribe me" done="You’re unsubscribed. We won’t send you the newsletter again." next={['/', 'Back to the home page']} />
    </section></>);
}
