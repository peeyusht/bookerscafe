// Newsletter issues, oldest first. Each is dated the Friday it goes out (India time).
// picks: five [book slug, why read it]. author.name must match an author in lib/data.js.
export const issues = [
  {
    number: 1,
    date: '2026-12-25',
    subject: 'Five books to finish before the New Year',
    preview: 'Short reads for the last week of the year, and the man who invented Malgudi.',
    title: 'Five books to finish before the New Year',
    intro: 'The last week of December is made for reading. These five are short, or easy to read in pieces, so you can start one tonight and still finish it this year.',
    picks: [
      ['malgudi-days', 'Gentle short stories from a small South Indian town. Read one with your morning tea, or five in a row.'],
      ['the-white-tiger', 'A driver tells you, with no shame at all, how he got ahead. Funny, furious and very hard to put down.'],
      ['train-to-pakistan', 'A border village in 1947, and the train that ends its peace. It is under 200 pages, and it stays with you far longer.'],
      ['surely-youre-joking-mr-feynman', 'A Nobel physicist picks locks, plays drums and gets into trouble. Open it at any chapter.'],
      ['a-brief-history-of-time', 'The slow one on this list. It is slim and needs no maths, so take it a chapter a night.'],
    ],
    author: {
      name: 'R. K. Narayan',
      note: 'He made up a town called Malgudi and set most of his fiction there, starting with Swami and Friends in 1935. Nothing very grand happens in it, and that is the charm: you come to know the place like a street you grew up on.',
    },
  },
];
