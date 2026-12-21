import { getCatalogue } from '@/lib/catalogue';

// Affiliate redirect: logs the click and forwards only to Amazon or Flipkart.
export async function GET(_req, { params }) {
  const { slug, retailer } = await params;
  const book = (await getCatalogue()).books.find((b) => b.slug === slug);
  if (!book || !['amazon', 'flipkart'].includes(retailer)) return new Response('Not found', { status: 404 });
  // Searched by title and author, not ISBN: many books' ISBNs are of a foreign edition, which the
  // Indian stores may not stock, while the same book is on sale there in another edition.
  const query = `${book.title} ${book.author}`;
  let url;
  if (retailer === 'amazon') {
    url = new URL('https://www.amazon.in/s');
    url.searchParams.set('k', query);
    url.searchParams.set('i', 'stripbooks'); // the Books department
    if (process.env.AMAZON_TAG) url.searchParams.set('tag', process.env.AMAZON_TAG);
  } else {
    url = new URL('https://www.flipkart.com/search');
    url.searchParams.set('q', query);
    if (process.env.FLIPKART_AFFID) url.searchParams.set('affid', process.env.FLIPKART_AFFID);
  }
  console.log(JSON.stringify({ event: 'click_out', book: slug, retailer, at: new Date().toISOString() }));
  return Response.redirect(url.toString(), 302);
}
