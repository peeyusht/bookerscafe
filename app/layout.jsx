import Link from 'next/link';
import './globals.css';

export const metadata = {
  metadataBase: new URL('https://bookerscafe.com'),
  title: { default: 'Bookerscafe — curated reading for India', template: '%s · Bookerscafe' },
  description: 'Find your next book by taste, by class and in your language. Hand-picked lists, a taste quiz and buy links to Amazon and Flipkart.',
  alternates: { canonical: './' }, // each page's own address, without query strings
  openGraph: { siteName: 'Bookerscafe', type: 'website', locale: 'en_IN' },
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet" />
      </head>
      <body>
        <header className="site">
          <nav aria-label="Main">
            <Link href="/" className="logo">bookerscafe</Link>
            <div className="navlinks">
              <Link href="/discover">Discover</Link>
              <Link href="/lists">Lists</Link>
              <Link href="/students">Students</Link>
              <Link href="/newsletter">Newsletter</Link>
            </div>
            <Link href="/quiz" className="btn btn-green btn-sm">Taste quiz</Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="site">
          <div className="wrap" style={{ padding: '48px 24px', display: 'flex', flexWrap: 'wrap', gap: 32, justifyContent: 'space-between' }}>
            <div className="stack" style={{ gap: 10, flex: '1 1 320px' }}>
              <span className="logo" style={{ color: '#fff', fontSize: 24 }}>bookerscafe</span>
              <p style={{ margin: 0, fontSize: 14, maxWidth: 440 }}>We earn a commission when you buy through our Amazon and Flipkart links, at no extra cost to you. Sponsored picks are always labelled.</p>
            </div>
            <div className="row" style={{ gap: 22, fontSize: 14, alignItems: 'flex-start' }}>
              <Link href="/about">About</Link>
              <Link href="/publishers">For publishers</Link>
              <Link href="/contact">Contact</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/affiliate-disclosure">Affiliate disclosure</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
