import Link from 'next/link';
import { requireAdmin } from '@/lib/admin';
import { ActionForm } from '@/components/admin-forms';
import { signOut } from '../actions';

export const metadata = { title: { default: 'Admin', template: '%s · Admin' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }) {
  await requireAdmin();
  return (
    <div className="wrap stack" style={{ padding: '32px 24px 72px', gap: 28 }}>
      <nav aria-label="Admin" className="row between" style={{ alignItems: 'center', borderBottom: '1px solid var(--line)', paddingBottom: 16 }}>
        <div className="row" style={{ gap: 20, fontWeight: 600 }}>
          <Link href="/admin">Admin</Link>
          <Link href="/admin/books">Books</Link>
          <Link href="/admin/lists">Lists</Link>
          <Link href="/admin/issues">Newsletter</Link>
          <Link href="/admin/categories">Categories</Link>
        </div>
        <ActionForm action={signOut} label="Sign out" busy="Signing out…" small />
      </nav>
      {children}
    </div>
  );
}
