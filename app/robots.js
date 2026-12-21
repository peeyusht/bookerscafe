export default function robots() {
  // Keep previews out of search until launch.
  const live = process.env.VERCEL_ENV === 'production' && process.env.ALLOW_INDEXING === '1';
  return live ? { rules: { userAgent: '*', allow: '/', disallow: ['/go/', '/api/'] }, sitemap: 'https://www.bookerscafe.com/sitemap.xml' }
    : { rules: { userAgent: '*', disallow: '/' } };
}
