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
| `NEWSLETTER_EDITOR`, `NEWSLETTER_SECRET` | The one person who can sign in to `/admin` and who gets the newsletter preview, and a long random secret that signs the approval link |
| `BOOK_ENGINE_EMAIL` | Optional; who gets the book engine's daily email (defaults to `NEWSLETTER_EDITOR`). It does not give access to `/admin` |
| `SITE_URL` | Optional; base address for links in emails |
| `AMAZON_TAG` | Amazon Associates tag added by `/go/...` links |
| `FLIPKART_AFFID` | Flipkart affiliate id |
| `ANTHROPIC_API_KEY`, `AI_MODEL` | Claude drafts book details and suggests books (default model `claude-opus-5-5`) |
| `GOOGLE_BOOKS_API_KEY` | Optional; a second source for book lookups, better for Indian-language editions |
| `ALLOW_INDEXING` | Set to `1` on production to let search engines index the site, then redeploy (it is read at build time) |

## What works now

- All public pages from the site plan
- `/admin`: books, lists, newsletter issues and categories. See below
- Taste quiz (client side), filters on `/discover`, affiliate redirect `/go/{book}/{amazon|flipkart}`, which searches the store by title and author (a book's ISBN is often of a foreign edition the Indian stores don't stock)
- `/api/enquiry`: business enquiries (publisher, school, brand) are sent to Anvay's website intake as leads when `WEBSITE_INTAKE_SECRET` is set (every submission is a new lead; Anvay does not de-duplicate). If Anvay does not accept it, it is emailed to `CONTACT_EMAIL`; if that fails too, the visitor sees an error. General questions are emailed to `CONTACT_EMAIL`
- Newsletter signup with email confirmation and unsubscribe. Until the database and email are set up, pages show a "coming soon" note; redeploy after setting them, as pages read the settings at build time
- Vercel BotID on the enquiry and newsletter forms (`instrumentation-client.js`, `lib/bots.js`). It runs only on Vercel, so requests from scripts or `curl` are refused there

## Admin area

Sign in at `/admin` with the `NEWSLETTER_EDITOR` address. A link is emailed; it works once, for 15 minutes, and the session lasts 7 days.

Content is in MongoDB (`books`, `lists`, `tags`, `issues`). Public pages are static and read it through a cache in `lib/catalogue.js`, which every save refreshes, so changes appear without a deploy. `lib/seed.js` is the starting content: it is copied into an empty database once and shown directly when there is no database.

To add many books, use **Import or suggest books** on the Books page (`lib/import.js` does the work). There are three ways:

- **Ask Claude for books**: describe a theme, such as "Marathi classics for Class 8". Claude suggests books, with a line on why to read each, and every suggestion is checked in the book databases; ones that can't be found are dropped, so an invented book never becomes a draft.
- **By title and author**: paste `Title — Author` lines, optionally `— Language` too. Open Library's search (then Google Books, if `GOOGLE_BOOKS_API_KEY` is set) finds the editions, and an Indian edition (ISBN 978-81 or 978-93) in the wanted language with a cover is chosen where there is one.
- **By ISBN**: each ISBN is looked up in Open Library, then Google Books.

Books already on the site or in drafts, in any edition, are skipped. Everything becomes a draft in `drafts`, and drafts never appear on public pages. The Books page lists them with their suggested genre, moods and summary; tick the right ones and **Publish ticked drafts**, or open one to edit it first. The **Look up** button on the book form does the same lookup for one book.

The book engine (`lib/engine-core.js`, set up at `/admin/engine`) runs every 2 hours through the `book-engine` schedule. While the site is filling up (the fast start: 50 books a day until it has 2,000, both set on the Engine page) every run adds its share of the day's books; after that it adds 10 a week, on Monday and Thursday mornings. It takes titles from the wishlist and Claude's ideas (the next theme from `lib/themes.js` at each run, plus the language and genre the site has least of), and checks each book: no duplicate (by ISBN, title and author, Open Library work, and Claude for translated titles; deleted books are remembered), found in Open Library or Google Books, details filled in by Claude, and a cover Claude has looked at, swapped for another edition's if wrong. Books that pass are published; the rest wait in drafts with the reason (up to 100; past that they are only listed in the run). The 8 am run emails `BOOK_ENGINE_EMAIL` (or `NEWSLETTER_EDITOR`, if that is not set) a summary of the last day, and each run can be undone on the Engine page. To run it now: **Run now** on the Engine page.

Look up also finds the cover picture, and `lib/suggest.js` asks Claude (Anthropic API, `ANTHROPIC_API_KEY`, default model `claude-opus-5-5`, which `AI_MODEL` can change) to draft the genre, moods, language (when no database has it) and a summary in its own words, from the publisher's description, which is read but never stored. Its answers must be from the site's own lists, and the editor checks everything before saving. Without a key, or if Claude fails or declines, those fields are just left empty.

Covers are Open Library or Google Books pictures, or photos uploaded on the book form. Uploads are shrunk in the browser and stored in the public Vercel Blob store `bookerscafe-covers` (`BLOB_READ_WRITE_TOKEN`), under `covers/` on production and `dev/covers/` elsewhere. Replacing or deleting a book's uploaded photo deletes it from the store.

Every admin page and action must call `requireAdmin()` first.

## Friday newsletter

1. Write the issue in `/admin`, dated the Friday it goes out.
2. On Thursday and Friday, between 9:00 and 9:15 India time, the `newsletter-preview` schedule emails the next issue to `NEWSLETTER_EDITOR`. To get one now: `vercel schedules invoke newsletter-preview`.
3. On or after the issue date, open the link in the preview and press Send. Nothing goes to readers until then.

Each reader is marked before their email is sent, so pressing Send again only reaches those who have not had the issue. If Resend's daily limit is reached, open the page again the next day. Anyone with the preview email can approve the issue, so do not forward it.

## Not built yet

- A public archive of past newsletter issues, and issues tailored to each reader's interests
- Subscribers are not sent to Anvay, because Anvay has no way yet to remove them when they unsubscribe
- Reader sign-in, My shelf, account and child profiles
- Live prices from retailer APIs
- Privacy policy and terms are drafts and need legal review
