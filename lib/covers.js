// What the admin area says about a book's or draft's cover. `coverCheck` holds the last check by
// Claude and the picture it looked at, so a changed picture counts as not checked.
// How many covers one press of "Check covers" looks at, to stay inside the 5-minute limit.
export const CHECK_BATCH = 40;

export function coverStatus(b) {
  if (!b.cover) return 'none';
  if (b.coverCheck?.cover !== b.cover) return 'unchecked';
  return b.coverCheck.ok ? 'ok' : 'flagged';
}
export const COVER_LABEL = { none: 'No cover', unchecked: 'Cover not checked', ok: 'Cover looks right', flagged: 'Cover flagged' };
export const COVER_TONE = { none: 'warn', unchecked: 'plain', ok: 'ok', flagged: 'bad' };
