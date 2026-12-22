import Link from 'next/link';
import './globals.css';
import { PublicOnly } from '@/components/AdminNav';
import { SiteNav } from '@/components/SiteNav';

export const metadata = {
  metadataBase: new URL('https://www.bookerscafe.com'),
  title: { default: 'Bookerscafe — curated reading for India', template: '%s · Bookerscafe' },
  description: 'Find your next book by taste, by class and in your language. Hand-picked lists, a taste quiz and buy links to Amazon and Flipkart.',
  alternates: { canonical: './' }, // each page's own address, without query strings
  openGraph: { siteName: 'Bookerscafe', type: 'website', locale: 'en_IN' },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Saira+Condensed:wght@600;700&display=swap" rel="stylesheet" />
      </head>
      <body>
        <PublicOnly><header className="site">
          <div className="bar">
            <Link href="/" className="logo"><img src="/brand/logo.png" alt="Booker's Cafe, home" width="1224" height="289" /></Link>
            <SiteNav />
            <form action="/discover" role="search" className="headsearch">
              <label htmlFor="hq" className="sr">Search books</label>
              <input id="hq" name="q" type="search" placeholder="Title, author or mood" />
              <button className="iconbtn" aria-label="Search">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
              </button>
            </form>
          </div>
        </header></PublicOnly>
        <main>{children}</main>
        <PublicOnly><footer className="site">
          <div className="wrap" style={{ padding: '48px 24px', display: 'flex', flexWrap: 'wrap', gap: 40, justifyContent: 'space-between' }}>
            <div className="stack" style={{ gap: 14, flex: '1 1 280px' }}>
              <span className="footlogo"><img src="/brand/logo.png" alt="Booker's Cafe" width="1224" height="289" loading="lazy" /></span>
              <p style={{ margin: 0, fontSize: 14, maxWidth: 360 }}>We earn a small commission when you buy through our Amazon and Flipkart links. It never changes which books we pick, and sponsored picks are always labelled.</p>
            </div>
            <nav aria-label="Footer" className="footnav">
              <Link href="/discover">Browse books</Link>
              <Link href="/about">About</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/lists">Lists</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/students">For students</Link>
              <Link href="/publishers">For publishers</Link>
              <Link href="/affiliate-disclosure">Affiliate disclosure</Link>
            </nav>
          </div>
          <div className="wrap" style={{ padding: '16px 24px 24px', borderTop: '1px solid rgba(255,255,255,0.15)', fontSize: 14 }}>
            © {new Date().getFullYear()} Booker&apos;s Cafe, a <a href="https://www.pavaktech.com/">Pavak Technologies Pvt Ltd</a> company.
          </div>
        </footer></PublicOnly>
      </body>
    </html>
  );
}
