import { books, moods, languages, genres } from '@/lib/data';
import Quiz from './Quiz';
export const metadata = { title: 'Taste quiz', description: 'Pick books you loved and get recommendations with a reason for each.' };
export default function Page() { return <Quiz books={books} moods={moods} languages={languages} genres={genres} />; }
