import { PageHead } from '@/components/ui';
import { TokenAction } from '@/components/forms';
import { isDue, issueDate, issueFromToken, renderIssue } from '@/lib/newsletter';
import { countWaiting, newsletterReady } from '@/lib/subscribers';

export const metadata = { title: 'Approve newsletter', robots: { index: false }, referrer: 'no-referrer' };

export default async function Approve({ searchParams }) {
  const { t } = await searchParams;
  const issue = await issueFromToken(t);
  if (!issue || !newsletterReady()) {
    return <PageHead eyebrow="Newsletter" title="This link is not valid" lead="Please open this page from your latest newsletter preview." />;
  }
  const waiting = await countWaiting(issue.number);
  const readers = `${waiting} confirmed ${waiting === 1 ? 'reader has' : 'readers have'}`;
  return (<>
    <PageHead eyebrow={`Issue ${issue.number} · ${issueDate(issue)}`} title={issue.title} lead={`${readers} not had this issue yet.`} />
    <section className="wrap stack" style={{ paddingBottom: 72 }}>
      {!isDue(issue) ? <p className="notice">You can send this issue from {issueDate(issue)}.</p>
        : waiting > 0 && <TokenAction url="/api/newsletter/send" token={t} label={`Send to ${waiting} ${waiting === 1 ? 'reader' : 'readers'}`} done="Sent to every confirmed reader." next={['/newsletter', 'Newsletter page']} />}
      <iframe title="The issue as readers will see it" sandbox="" srcDoc={(await renderIssue(issue)).html} style={{ width: '100%', maxWidth: 680, height: 1500, border: '1px solid var(--line)', borderRadius: 12 }} />
    </section>
  </>);
}
