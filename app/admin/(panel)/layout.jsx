import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { ActionForm } from '@/components/admin-forms';
import { AdminNav } from '@/components/AdminNav';
import { signOut } from '../actions';

export const metadata = { title: { default: 'Admin', template: '%s · Admin' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }) {
  await requireAdmin();
  return (
    <div className="admin">
      <header className="adminbar">
        <div className="wrap adminbarrow">
          <Link href="/admin" className="adminlogo">
            <span className="plate"><img src="/brand/logo.png" alt="Booker's Cafe" width="1224" height="289" /></span>
            <span>ADMIN</span>
          </Link>
          <AdminNav />
          <a href="/" className="tosite">View the site ↗</a>
          <div className="signout"><ActionForm action={signOut} label="Sign out" busy="Signing out…" small /></div>
        </div>
      </header>
      <div className="wrap adminmain">{children}</div>
    </div>
  );
}
