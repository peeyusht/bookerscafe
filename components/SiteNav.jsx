'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  ['/discover', 'Browse books', ['/discover', '/genre', '/mood', '/language', '/author', '/search']],
  ['/lists', 'Lists', ['/lists']],
  ['/students', 'For students', ['/students']],
  ['/quiz', 'Taste quiz', ['/quiz']],
  ['/newsletter', 'Newsletter', ['/newsletter']],
];

// The main menu, marking the section the reader is in.
export function SiteNav() {
  const path = usePathname() || '/';
  return (
    <nav aria-label="Main" className="navlinks">
      {LINKS.map(([href, label, under]) => {
        const here = under.some((p) => path === p || path.startsWith(`${p}/`));
        return <Link key={href} href={href} aria-current={here ? 'page' : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
