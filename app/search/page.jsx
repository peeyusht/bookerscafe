import { redirect } from 'next/navigation';
export default async function Search({ searchParams }) {
  const sp = await searchParams;
  const q = sp.q || '';
  redirect(q ? `/discover?q=${encodeURIComponent(q)}` : '/discover');
}
