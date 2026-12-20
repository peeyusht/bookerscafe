import { getCatalogue } from '@/lib/catalogue';
import Quiz from './Quiz';
export const metadata = { title: 'Taste quiz', description: 'Pick books you loved and get recommendations with a reason for each.' };
export default async function Page() { const { books, moods, languages, genres } = await getCatalogue(); return <Quiz books={books} moods={moods} languages={languages} genres={genres} />; }
