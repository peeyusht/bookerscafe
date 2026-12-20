// Starting content. It is copied into the database once; after that, edit it in /admin.
// Without a database (a fresh local copy) the site shows this directly.
export const moods = [
  { slug: 'cosy', name: 'Cosy' },
  { slug: 'edge-of-seat', name: 'Edge-of-seat' },
  { slug: 'uplifting', name: 'Uplifting' },
  { slug: 'dark', name: 'Dark' },
  { slug: 'funny', name: 'Funny' },
  { slug: 'thought-provoking', name: 'Thought-provoking' },
];

export const languages = [
  { slug: 'english', code: 'en', name: 'English' },
  { slug: 'hindi', code: 'hi', name: 'हिन्दी' },
  { slug: 'marathi', code: 'mr', name: 'मराठी' },
  { slug: 'bengali', code: 'bn', name: 'বাংলা' },
  { slug: 'tamil', code: 'ta', name: 'தமிழ்' },
  { slug: 'malayalam', code: 'ml', name: 'മലയാളം' },
];

export const genres = [
  { slug: 'literary-fiction', name: 'Literary fiction' },
  { slug: 'thriller', name: 'Thriller and crime' },
  { slug: 'classics', name: 'Classics' },
  { slug: 'non-fiction', name: 'Non-fiction' },
  { slug: 'science', name: 'Science' },
  { slug: 'mythology', name: 'Mythology' },
];

const C = ['#1F4D3A', '#2B3A67', '#7A3B2E', '#8A5A12', '#3F5F7F', '#5B3A6B'];

export const books = [
  { slug: 'the-god-of-small-things', title: 'The God of Small Things', author: 'Arundhati Roy', isbn: '9780006550686', language: 'english', genre: 'literary-fiction', moods: ['dark', 'thought-provoking'], summary: 'Twins in 1960s Kerala and the small rule-breaking that changes a family for ever. Lush, playful language over a sad story.' },
  { slug: 'the-white-tiger', title: 'The White Tiger', author: 'Aravind Adiga', isbn: '9781416562603', language: 'english', genre: 'literary-fiction', moods: ['dark', 'funny'], summary: 'A driver from a poor village tells how he escaped servitude in modern India. Sharp, darkly comic and fast.' },
  { slug: 'sacred-games', title: 'Sacred Games', author: 'Vikram Chandra', isbn: '9780061130359', language: 'english', genre: 'thriller', moods: ['edge-of-seat', 'dark'], summary: 'A Sikh police inspector and a Mumbai gangster circle each other across a huge, crowded city.' },
  { slug: 'serious-men', title: 'Serious Men', author: 'Manu Joseph', isbn: '9780393338614', language: 'english', genre: 'literary-fiction', moods: ['funny', 'thought-provoking'], summary: 'A clerk at a research institute invents a genius son to beat the system that looks down on him.' },
  { slug: 'train-to-pakistan', title: 'Train to Pakistan', author: 'Khushwant Singh', isbn: '9780143065883', language: 'english', genre: 'classics', moods: ['dark', 'thought-provoking'], summary: 'A border village in 1947, peaceful until a train of the dead arrives. Short and unforgettable.' },
  { slug: 'godaan', title: 'गोदान (Godaan)', author: 'Premchand', isbn: '9788171828340', language: 'hindi', genre: 'classics', moods: ['thought-provoking'], summary: 'A poor farmer’s lifelong wish to own a cow, and what debt and custom cost him. A cornerstone of Hindi fiction.' },
  { slug: 'malgudi-days', title: 'Malgudi Days', author: 'R. K. Narayan', isbn: '9780143039655', language: 'english', genre: 'classics', moods: ['cosy', 'funny'], summary: 'Gentle short stories from a small South Indian town. Perfect for reading a few at a time.' },
  { slug: 'the-palace-of-illusions', title: 'The Palace of Illusions', author: 'Chitra Banerjee Divakaruni', isbn: '9780307388261', language: 'english', genre: 'mythology', moods: ['uplifting', 'thought-provoking'], summary: 'The Mahabharata retold by Draupadi, in her own voice.' },
  { slug: 'wings-of-fire', title: 'Wings of Fire', author: 'A. P. J. Abdul Kalam', isbn: '9788173711466', language: 'english', genre: 'non-fiction', moods: ['uplifting'], summary: 'The autobiography of India’s missile man and former President, from Rameswaram to the space programme.' },
  { slug: 'a-brief-history-of-time', title: 'A Brief History of Time', author: 'Stephen Hawking', isbn: '9780553380163', language: 'english', genre: 'science', moods: ['thought-provoking'], summary: 'Black holes, the Big Bang and time itself, explained for readers with no maths.' },
  { slug: 'surely-youre-joking-mr-feynman', title: 'Surely You’re Joking, Mr. Feynman!', author: 'Richard P. Feynman', isbn: '9780393316049', language: 'english', genre: 'science', moods: ['funny', 'uplifting'], summary: 'Stories from a Nobel physicist who picked locks, played drums and loved puzzles. Shows science as fun.' },
  { slug: 'sapiens', title: 'Sapiens', author: 'Yuval Noah Harari', isbn: '9780099590088', language: 'english', genre: 'non-fiction', moods: ['thought-provoking'], summary: 'A brisk history of humankind, from foragers to the age of money and empire.' },
].map((b, i) => ({ ...b, color: C[i % C.length] }));

export const lists = [
  { slug: 'indian-thrillers', tag: 'Indian fiction', audience: 'general', title: 'Dark, sharp novels of modern India', intro: 'Power, class and the city, told with bite.', items: [
    ['sacred-games', 'The big one: a cop, a gangster and all of Mumbai.'],
    ['the-white-tiger', 'Short, funny and furious.'],
    ['serious-men', 'A satire that makes you laugh, then wince.'],
  ] },
  { slug: 'class-10-science', tag: 'Class 10', audience: 'class', classLevel: 10, title: 'Science, beyond the textbook', intro: 'Books that make physics and the scientific mind click.', items: [
    ['a-brief-history-of-time', 'The universe in plain words.'],
    ['surely-youre-joking-mr-feynman', 'Shows that science is curiosity and play.'],
    ['wings-of-fire', 'How a boy from Rameswaram built rockets.'],
  ] },
  { slug: 'if-you-liked-sapiens', tag: 'Non-fiction', audience: 'general', title: 'If you liked Sapiens', intro: 'Big-picture books that change how you see the world.', items: [
    ['a-brief-history-of-time', 'From human history to the history of everything.'],
    ['wings-of-fire', 'One life inside India’s science story.'],
  ] },
  { slug: 'start-with-the-classics', tag: 'Classics', audience: 'general', title: 'Indian classics to start with', intro: 'Short, readable and worth it.', items: [
    ['malgudi-days', 'Gentle stories, read one a night.'],
    ['train-to-pakistan', 'Partition in under 200 pages.'],
    ['godaan', 'The essential Hindi novel.'],
  ] },
];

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
