// The book engine: takes books from the wishlist and from Claude's ideas, checks each one, and
// publishes the ones that pass every check. Everything it reads or changes comes through `d`, so it
// can be tested without the database, the book databases or Claude (lib/engine.js passes the real ones).
import { sameBook } from './lookup.js';
import { THEMES } from './themes.js';

// The fast start: `perDay` books a day until the site has `goal` books, then `perWeek` books a week.
export const ENGINE_DEFAULTS = { perWeek: 10, perDay: 50, goal: 2000, autoPublish: true };
export const RUN_MAX = 10; // books one run adds at most
export const MANUAL_RUN = 5; // books "Run now" adds, whatever the limits
export const DRAFTS_MAX = 100; // books waiting for the editor; past this, books that fail a check are not kept
const TIME_BUDGET = 190_000; // ms: no new book is started after this, so a run ends inside the 5-minute limit
const IST = 5.5 * 3600e3;
const HOUR = 3600e3;
const DAY = 24 * HOUR;
export const EVERY_HOURS = 2; // the schedule runs every 2 hours (vercel.json)
export const RUN_DAYS = [1, 4]; // at the normal pace, only Monday and Thursday at 8 am India time
export const RUN_HOUR = 8; // the daily email goes from this run

const ist = (now) => new Date(now.getTime() + IST); // its UTC fields are the India-time ones

// The start of the day (midnight India time) that `now` is in.
export function dayStart(now) {
  const t = ist(now);
  t.setUTCHours(0, 0, 0, 0);
  return new Date(t.getTime() - IST);
}

// The start of the week (Monday, midnight India time) that `now` is in.
export function weekStart(now) {
  return new Date(dayStart(now).getTime() - ((ist(now).getUTCDay() + 6) % 7) * DAY);
}

// Whether the site is still filling up: the fast start runs until the goal is reached.
export const fastStart = (settings, bookCount) => Boolean(settings.perDay && settings.goal && bookCount < settings.goal);

// Whether a scheduled run at `now` should add books at the normal pace (Monday and Thursday mornings).
const normalRunAt = (now) => RUN_DAYS.includes(ist(now).getUTCDay()) && ist(now).getUTCHours() === RUN_HOUR;

// When the next scheduled run that adds books is.
export function nextRun(now, fast) {
  const first = Math.floor((now.getTime() + IST) / (EVERY_HOURS * HOUR) + 1) * EVERY_HOURS * HOUR - IST;
  for (let t = first; t < now.getTime() + 8 * DAY; t += EVERY_HOURS * HOUR) {
    const at = new Date(t);
    if (fast || normalRunAt(at)) return at;
  }
  return null;
}

// Books added since `since` by runs that were not undone.
export const addedSince = (runs, since) => runs.filter((r) => !r.undone && new Date(r.at) >= since).reduce((n, r) => n + r.published.length, 0);
export const addedThisWeek = (runs, now) => addedSince(runs, weekStart(now));

// How many books a run may add. Fast start: what is left of today's books, spread over the runs left
// today (so a short run is made up later), never past the goal. Normal pace: what is left of the week's.
export function roomFor({ settings, bookCount, added, now, trigger }) {
  if (trigger === 'manual') return MANUAL_RUN;
  if (fastStart(settings, bookCount)) {
    const runsLeft = Math.max(1, Math.ceil((24 - ist(now).getUTCHours()) / EVERY_HOURS));
    return Math.max(0, Math.min(RUN_MAX, Math.ceil((settings.perDay - added.today) / runsLeft), settings.goal - bookCount));
  }
  if (!normalRunAt(now)) return 0;
  return Math.max(0, Math.min(RUN_MAX, Math.ceil(settings.perWeek / RUN_DAYS.length), settings.perWeek - added.week));
}

// What Claude is asked for. Each run takes the next idea in turn: the themes, then the language and
// the genre the site has least of, so a fast start does not ask for the same kind of book all day.
export function chooseTheme(cat, now) {
  const fewest = (tags, key) => tags.map((t) => [t, cat.books.filter((b) => b[key] === t.slug).length]).sort((a, b) => a[1] - b[1])[0]?.[0];
  const lang = fewest(cat.languages.filter((l) => l.code && l.code !== 'en'), 'language');
  const genre = fewest(cat.genres, 'genre');
  const ideas = [...THEMES];
  if (lang) ideas.push(`Much-loved ${lang.name} books, in ${lang.name} or in a well-known English translation`);
  if (genre) ideas.push(`The best ${genre.name} books for readers in India`);
  return ideas[Math.floor(now.getTime() / (EVERY_HOURS * HOUR)) % ideas.length];
}

const surname = (name) => String(name ?? '').toLowerCase().replace(/[^a-z ]/g, ' ').trim().split(/\s+/).at(-1) ?? '';
const sameAuthor = (a, b) => Boolean(surname(a)) && surname(a) === surname(b);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// One line per book: "Godaan (Premchand)".
const names = (list) => list.map((b) => `${b.title}${b.author ? ` (${b.author})` : ''}`).join('; ');

// A plain account of a run, for the admin page.
export function describeRun(run) {
  const lines = [];
  if (run.note) lines.push(run.note);
  if (run.theme) lines.push(`Claude’s ideas this time: “${run.theme}”.`);
  lines.push(run.published.length ? `Published ${plural(run.published.length, 'book')}: ${names(run.published)}.` : 'No books were published.');
  if (run.review.length) lines.push(`Waiting for you in drafts (${run.review.length}):\n${run.review.map((b) => `• ${b.title} (${b.author}): ${b.reason}`).join('\n')}`);
  if (run.dropped?.length) lines.push(`Failed a check and not kept, because ${DRAFTS_MAX} drafts are already waiting for you: ${run.dropped.map((b) => `${b.title} (${b.reason})`).join('; ')}.`);
  if (run.duplicates.length) lines.push(`Skipped as already on the site: ${run.duplicates.map((b) => `${b.title}${b.of && b.of !== b.title ? ` (same as ${b.of})` : ''}`).join('; ')}.`);
  if (run.notFound.length) lines.push(`Not found in the book databases, so skipped: ${names(run.notFound)}.`);
  if (run.failed.length) lines.push(`Could not be checked just now (tried again next time): ${names(run.failed)}.`);
  return lines.join('\n\n');
}

// Runs the engine once. `trigger` is 'schedule' or 'manual'. Returns the run, which is also saved.
export async function runEngine(d, { trigger = 'schedule', now = new Date(), clock = () => Date.now() } = {}) {
  const started = clock();
  const run = { id: d.newId(), at: now, trigger, theme: '', note: '', published: [], review: [], dropped: [], duplicates: [], notFound: [], failed: [] };
  if (!(await d.lock())) return { ...run, note: 'The engine is already running. Please try again in a few minutes.', skipped: true };
  try {
    const settings = { ...ENGINE_DEFAULTS, ...(await d.getSettings()) };
    const [cat, drafts, removed] = await Promise.all([d.catalogue(), d.drafts(), d.removed()]);
    const fast = fastStart(settings, cat.books.length);
    const added = { today: await d.addedSince(dayStart(now)), week: await d.addedSince(weekStart(now)) };
    const room = roomFor({ settings, bookCount: cat.books.length, added, now, trigger });
    if (!room) {
      // Most scheduled runs at the normal pace have nothing to do, and say nothing.
      if (trigger !== 'manual' && !fast && !normalRunAt(now)) return { ...run, skipped: true, quiet: true };
      run.note = fast ? `Today’s ${plural(settings.perDay, 'book')} are already added.`
        : settings.perWeek ? `This week’s ${plural(settings.perWeek, 'book')} are already added.` : 'The engine is paused: books a week is set to 0.';
      await d.saveRun(run);
      return run;
    }
    let draftsLeft = DRAFTS_MAX - drafts.filter((x) => x.engine?.reason).length;

    const known = [...cat.books, ...drafts];
    const isbns = new Set(known.map((b) => b.isbn));
    const works = new Set(known.map((b) => b.work).filter(Boolean));
    const removedWorks = new Set(removed.map((b) => b.work).filter(Boolean));
    const accepted = []; // books this run has published or put in drafts

    // The wishlist comes first, but leaves room for Claude's ideas; leftover wishlist books fill any gap.
    const wish = await d.wishlist(room * 3);
    const fromWish = Math.min(wish.length, Math.ceil(room * 0.6));
    let ideas = [];
    if (d.aiReady()) {
      run.theme = chooseTheme(cat, now);
      const skip = [...known, ...removed, ...wish].filter((b) => b.title).map((b) => `${b.title} by ${b.author}`);
      ideas = (await d.suggestBooks(run.theme, cat, skip, Math.min(15, room * 2 + 2))) ?? [];
      if (!ideas.length) run.note = 'Claude could not suggest books this time, so only the wishlist was used.';
    }
    const queue = [...wish.slice(0, fromWish).map((w) => ({ ...w, wish: true })), ...ideas, ...wish.slice(fromWish).map((w) => ({ ...w, wish: true }))];

    // Looks at one book and says what to do with it.
    async function check(want) {
      const dup = known.concat(accepted).find((b) => b.title && sameBook(want, b));
      if (dup) return { status: 'duplicate', of: dup.title };
      if (removed.some((b) => sameBook(want, b))) return { status: 'duplicate', of: 'a book you removed' };
      const mine = cat.books.filter((b) => sameAuthor(b.author, want.author));
      const same = mine.length ? await d.sameWork(want, mine) : false;
      if (same) return { status: 'duplicate', of: same.title };
      const best = await d.bestEdition(want, cat, isbns); // throws when the book databases fail
      if (!best) return { status: 'notFound' };
      const work = best.b.work || '';
      if (work && (works.has(work) || removedWorks.has(work))) return { status: 'duplicate', of: known.find((b) => b.work === work)?.title || 'a book you removed' };
      isbns.add(best.isbn);
      if (work) works.add(work);
      const doc = { isbn: best.isbn, found: true, ...(await d.details(best.isbn, cat, best.b)), engine: { run: run.id } };
      if (want.reason) doc.reason = want.reason;
      if (!want.wish && run.theme) doc.theme = run.theme;
      if (!doc.ai || !d.isComplete(doc, cat)) return { status: 'review', doc, reason: 'Claude could not fill in every detail' };
      // The cover: Claude looks at it, and at other editions' covers until one is right.
      let look = doc.cover ? await d.checkCover(doc) : null;
      if (!look?.ok && clock() - started < TIME_BUDGET) {
        const code = cat.languages.find((l) => l.slug === doc.language)?.code || 'en';
        const others = await d.otherCovers({ title: doc.title, author: doc.author, code, isbn: doc.isbn, cover: doc.cover }).catch(() => []);
        for (const o of others.slice(0, 4)) {
          const l = await d.checkCover({ ...doc, cover: o.url });
          if (l?.ok) { doc.cover = o.url; look = l; break; }
        }
      }
      if (look) doc.coverCheck = { cover: doc.cover, ok: look.ok, note: look.note, at: now };
      if (!doc.cover) return { status: 'review', doc, reason: 'No cover found' };
      if (!look) return { status: 'review', doc, reason: 'Claude could not check the cover' };
      if (!look.ok) return { status: 'review', doc, reason: `Cover flagged: ${look.note}` };
      return { status: 'ready', doc };
    }

    let ready = 0; // published, or ready to publish
    let busy = 0;
    let next = 0;
    async function worker() {
      while (next < queue.length && ready + busy < room && clock() - started < TIME_BUDGET) {
        const want = queue[next++];
        busy++;
        let r;
        try { r = await check(want); } catch { r = { status: 'failed' }; }
        busy--;
        const who = { title: r.doc?.title || want.title, author: r.doc?.author || want.author };
        if (r.status === 'ready' && settings.autoPublish) {
          let p;
          try { p = await d.publish(r.doc, cat.books.length + ready, { run: run.id }); } catch { p = { result: 'failed' }; }
          if (p.result === 'added') { ready++; accepted.push(r.doc); run.published.push({ ...who, slug: p.slug }); }
          else { r = { status: 'review', doc: r.doc, reason: p.result === 'slug' ? 'Another book has the same page address' : 'Could not be saved just now' }; }
        } else if (r.status === 'ready') {
          ready++;
          r = { status: 'review', doc: r.doc, reason: 'Ready to publish (auto-publish is off)' };
        }
        if (r.status === 'review' && draftsLeft > 0) {
          draftsLeft--;
          accepted.push(r.doc);
          await d.addDraft({ ...r.doc, engine: { run: run.id, reason: r.reason } });
          run.review.push({ ...who, isbn: r.doc.isbn, reason: r.reason });
        } else if (r.status === 'review') run.dropped.push({ ...who, reason: r.reason }); // too many waiting already
        if (r.status === 'duplicate') run.duplicates.push({ ...who, of: r.of });
        if (r.status === 'notFound') run.notFound.push(who);
        if (r.status === 'failed') run.failed.push(who);
        if (want.wish) await d.markWish(want.id, r.status);
      }
    }
    await Promise.all([worker(), worker(), worker()]);
    if (!queue.length && !run.note) run.note = d.aiReady() ? 'There was nothing to add.' : 'The wishlist is empty, and Claude is not set up to suggest books.';
    await d.saveRun(run);
    if (run.published.length) await d.refresh();
    return run;
  } finally {
    await d.unlock();
  }
}

// One email's worth of runs (the last day's): totals, then what is waiting for the editor.
export function describeDay(runs, { bookCount, settings }) {
  const done = runs.filter((r) => !r.undone);
  const published = done.flatMap((r) => r.published);
  const review = done.flatMap((r) => r.review);
  const lines = [`In the last day the engine published ${plural(published.length, 'book')}${published.length ? `: ${names(published)}` : ''}.`];
  lines.push(fastStart(settings, bookCount) ? `The site now has ${bookCount} books, on the way to ${settings.goal} at ${settings.perDay} a day.` : `The site has ${bookCount} books.`);
  if (review.length) lines.push(`Waiting for you in drafts (${review.length}):\n${review.map((b) => `• ${b.title} (${b.author}): ${b.reason}`).join('\n')}`);
  const dropped = done.flatMap((r) => r.dropped ?? []).length;
  if (dropped) lines.push(`${plural(dropped, 'book')} failed a check and were not kept, because ${DRAFTS_MAX} drafts are already waiting. Publishing or deleting drafts makes room.`);
  return lines.join('\n\n');
}
