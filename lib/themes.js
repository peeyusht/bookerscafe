// Themes for the book engine's Monday run, one a week in turn.
export const THEMES = [
  'Modern Indian novels in English that book clubs in India love',
  'Classics of Hindi literature, in Hindi',
  'Marathi classics and favourites, in Marathi',
  'Bengali classics and detective stories, in Bengali or well-known English translations',
  'Tamil and Malayalam classics, in the original or well-known English translations',
  'Indian mythology retold for modern readers',
  'Gripping Indian thrillers and crime novels',
  'Indian history and politics for curious general readers',
  'Books for Indian students in Class 6 to 8 that go beyond the textbook',
  'Books for Indian students in Class 9 to 12 about science, maths and careers',
  'Short, cosy books by Indian writers to read in a weekend',
  'Popular science and big-idea non-fiction loved by Indian readers',
];
export const themeOfWeek = (date = new Date()) => THEMES[Math.floor(date.getTime() / (7 * 24 * 3600 * 1000)) % THEMES.length];

