'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [['/admin', 'Dashboard'], ['/admin/books', 'Books'], ['/admin/books/import', 'Import'], ['/admin/engine', 'Engine'], ['/admin/lists', 'Lists'], ['/admin/issues', 'Newsletter'], ['/admin/categories', 'Categories']];
// The most specific link that matches the page is the current one, so Import is not also Books.
const current = (path) => LINKS.map(([h]) => h).filter((h) => path === h || (h !== '/admin' && path.startsWith(`${h}/`))).sort((a, b) => b.length - a.length)[0];

export function AdminNav() {
  const here = current(usePathname());
  return (
    <nav aria-label="Admin" className="adminlinks">
      {LINKS.map(([href, name]) => <Link key={href} href={href} aria-current={href === here ? 'page' : undefined}>{name}</Link>)}
    </nav>
  );
}

// The public header and footer, left out of the admin area, which has its own bar.
export function PublicOnly({ children }) {
  return usePathname().startsWith('/admin') ? null : children;
}
