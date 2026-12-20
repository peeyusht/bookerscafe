import { redirect } from 'next/navigation';
export default async function Search({ searchParams }) {
  const q = (await searchParams).q || '';
  redirect(q ? `/discover?q=${encodeURIComponent(q)}` : '/discover');
}
