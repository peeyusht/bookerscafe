import { getCatalogue } from '@/lib/catalogue';

// Affiliate redirect: logs the click and forwards only to Amazon or Flipkart.
export async function GET(_req, { params }) {
  const { slug, retailer } = await params;
  const book = (await getCatalogue()).books.find((b) => b.slug === slug);
  if (!book || !['amazon', 'flipkart'].includes(retailer)) return new Response('Not found', { status: 404 });
  let url;
  if (retailer === 'amazon') {
    url = new URL('https://www.amazon.in/s');
    url.searchParams.set('k', book.isbn);
    if (process.env.AMAZON_TAG) url.searchParams.set('tag', process.env.AMAZON_TAG);
  } else {
    url = new URL('https://www.flipkart.com/search');
    url.searchParams.set('q', book.isbn);
    if (process.env.FLIPKART_AFFID) url.searchParams.set('affid', process.env.FLIPKART_AFFID);
  }
  console.log(JSON.stringify({ event: 'click_out', book: slug, retailer, at: new Date().toISOString() }));
  return Response.redirect(url.toString(), 302);
}
