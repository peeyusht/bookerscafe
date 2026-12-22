import { redirect } from 'next/navigation';
import { adminReady, isAdmin } from '@/lib/admin';
import { ActionForm } from '@/components/admin-forms';
import { requestLink, signIn } from '../actions';

export const metadata = { title: 'Admin sign-in', robots: { index: false, follow: false }, referrer: 'no-referrer' };

export default async function Login({ searchParams }) {
  const { t } = await searchParams;
  if (await isAdmin()) redirect('/admin');
  let form = <p className="notice" style={{ margin: 0 }}>The admin area is not set up here.</p>;
  if (adminReady()) {
    // A button, because mail scanners open links and would use this one up.
    form = t
      ? <ActionForm action={signIn} label="Sign in" busy="Signing in…"><input type="hidden" name="token" value={String(t)} /></ActionForm>
      : <ActionForm action={requestLink} label="Email me a link" busy="Sending…"><label className="field">Email<input className="input" name="email" type="email" required autoComplete="email" /></label></ActionForm>;
  }
  return (
    <div className="loginpage">
      <div className="card logincard">
        <a href="/" className="loginlogo"><img src="/brand/logo.png" alt="Booker's Cafe, home" width="1224" height="289" /></a>
        <div><p className="eyebrow">Admin</p><h1>Sign in</h1></div>
        <p className="muted" style={{ margin: 0 }}>{t ? 'Press the button to finish signing in.' : 'We’ll email you a link that works for 15 minutes. There is no password.'}</p>
        {form}
        <p className="muted small" style={{ margin: 0 }}><a href="/">Back to the site</a></p>
      </div>
    </div>
  );
}
