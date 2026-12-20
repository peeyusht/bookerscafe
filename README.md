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
| `CONTACT_EMAIL` | Optional public email, shown on the contact page (set at build time) and when an enquiry cannot be delivered |
| `AMAZON_TAG` | Amazon Associates tag added by `/go/...` links |
| `FLIPKART_AFFID` | Flipkart affiliate id |
| `ALLOW_INDEXING` | Set to `1` on production to let search engines index the site |

## What works now

- All public pages from the site plan, with a 12-book sample catalogue in `lib/data.js`
- Taste quiz (client side), filters on `/discover`, affiliate redirect `/go/{book}/{amazon|flipkart}`
- `/api/enquiry`: business enquiries (publisher, school, brand) are sent to Anvay's website intake as leads when `WEBSITE_INTAKE_SECRET` is set (every submission is a new lead; Anvay does not de-duplicate). If Anvay does not accept it, the visitor sees an error. General questions are refused until there is somewhere to store them
- `/api/subscribe`: validates newsletter signups, then refuses them until storage exists; pages show a "coming soon" note (`NewsletterSoon`) in place of `NewsletterForm`

## Not built yet

- Database (Supabase) and storage of subscribers and enquiries
- Confirmation email, and creating the Anvay lead after a subscriber confirms (`sendToAnvay` in `lib/anvay.js`)
- Removing a lead from Anvay on unsubscribe or deletion (Anvay has no endpoint for this yet)
- Sign-in, My shelf, account and child profiles, admin area
- Live prices from retailer APIs
- Bot protection (Turnstile) on forms
- Privacy policy and terms are drafts and need legal review
