import Link from 'next/link';
export default function NotFound() {
  return (<section className="wrap section stack" style={{ alignItems: 'flex-start' }}>
    <p className="eyebrow">404</p><h1 style={{ fontSize: 44 }}>This page has gone missing</h1>
    <p className="lead">Try a search, or start with a list.</p>
    <form action="/discover" className="row" role="search" style={{ width: '100%', maxWidth: 560 }}><label htmlFor="nq" className="sr">Search books</label><input id="nq" name="q" className="input" placeholder="Search books" /><button className="btn btn-primary">Search</button></form>
    <Link href="/lists">Browse lists →</Link>
  </section>);
}
