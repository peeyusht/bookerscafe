# Bookerscafe

Curated book discovery for India: lists by taste, class and language, a taste quiz, and buy links to Amazon and Flipkart.

Built with Next.js (App Router). Book, list and category pages are pre-rendered so search engines see their content.

## Run locally

```
npm install
npm run dev
```

## Environment variables

Copy `.env.example` to `.env.local` (or set them in Vercel):

| Variable | Purpose |
| --- | --- |
| `WEBSITE_INTAKE_SECRET` | Secret for Anvay's website intake; must match `WEBSITE_INTAKE_SITES_BOOKERSCAFE` in Anvay |
| `ANVAY_INTAKE_URL` | Optional; defaults to `https://anvay.pavaktech.com/api/public/contact-form` |
| `CONTACT_EMAIL` | Public email shown on the contact page. With email set up, it also receives general questions and enquiries Anvay rejects |
| `MONGODB_URI` | MongoDB Atlas cluster `bookerscafe` for subscribers, in the Atlas project `Bookerscafe`, with separate logins for production and development. Production uses the database `bookerscafe`; previews and local use `bookerscafe_dev` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Sends email through Resend; the sender's domain must be verified there |
| `SITE_URL` | Optional; base address for links in emails |
| `AMAZON_TAG` | Amazon Associates tag added by `/go/...` links |
| `FLIPKART_AFFID` | Flipkart affiliate id |
| `ALLOW_INDEXING` | Set to `1` on production to let search engines index the site, then redeploy (it is read at build time) |

## What works now

- All public pages from the site plan, with a 12-book sample catalogue in `lib/data.js`
- Taste quiz (client side), filters on `/discover`, affiliate redirect `/go/{book}/{amazon|flipkart}`
- `/api/enquiry`: business enquiries (publisher, school, brand) are sent to Anvay's website intake as leads when `WEBSITE_INTAKE_SECRET` is set (every submission is a new lead; Anvay does not de-duplicate). If Anvay does not accept it, it is emailed to `CONTACT_EMAIL`; if that fails too, the visitor sees an error. General questions are emailed to `CONTACT_EMAIL`
- Newsletter signup with email confirmation and unsubscribe. Until the database and email are set up, pages show a "coming soon" note; redeploy after setting them, as pages read the settings at build time
- Vercel BotID on the enquiry and newsletter forms (`instrumentation-client.js`, `lib/bots.js`). It runs only on Vercel, so requests from scripts or `curl` are refused there

## Not built yet

- Sending the Friday newsletter. Every issue must link to `/newsletter/preferences?t=<token>` so readers can unsubscribe
- Subscribers are not sent to Anvay, because Anvay has no way yet to remove them when they unsubscribe
- Sign-in, My shelf, account and child profiles, admin area
- Live prices from retailer APIs
- Privacy policy and terms are drafts and need legal review
