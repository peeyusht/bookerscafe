import { redirect } from 'next/navigation';
import { adminReady, isAdmin } from '@/lib/admin';
import { ActionForm } from '@/components/admin-forms';
import { PageHead } from '@/components/ui';
import { requestLink, signIn } from '../actions';

export const metadata = { title: 'Admin sign-in', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function Login({ searchParams }) {
  const { t } = await searchParams;
  if (await isAdmin()) redirect('/admin');
  let form = <p className="notice">The admin area is not set up here.</p>;
  if (adminReady()) {
    // A button, because mail scanners open links and would use this one up.
    form = t
      ? <ActionForm action={signIn} label="Sign in" busy="Signing in…"><input type="hidden" name="token" value={String(t)} /></ActionForm>
      : <ActionForm action={requestLink} label="Email me a link" busy="Sending…"><label className="field">Email<input className="input" name="email" type="email" required autoComplete="email" /></label></ActionForm>;
  }
  return (<>
    <PageHead eyebrow="Admin" title="Sign in" lead={t ? 'Press the button to finish signing in.' : 'We’ll email you a link. There is no password.'} />
    <section className="wrap" style={{ paddingBottom: 72 }}>{form}</section>
  </>);
}
