import Link from 'next/link';
import { PageHead } from '@/components/ui';
export const metadata = { title: 'About' };
export default function About() {
  return (<><PageHead eyebrow="About" title="From lending library to reading guide" />
    <section className="wrap prose" style={{ paddingBottom: 72 }}>
      <p>Bookerscafe began as a subscription library that delivered books to members’ doors. Reading habits changed, and we closed the library. What readers still asked us for was the same thing: <em>what should I read next?</em></p>
      <p>So Bookerscafe is now a reading guide. We make hand-picked lists, with a reason for every book, and point you to the best place to buy it.</p>
      <h2>How picks are made</h2>
      <p>People choose every book on a list. We use software to tag books by mood and genre and to suggest similar titles, then a person checks each pick.</p>
      <h2>How we earn money</h2>
      <p>When you buy through our Amazon or Flipkart links, we may earn a small commission at no extra cost to you. Publishers can also pay for clearly labelled placements. <Link href="/affiliate-disclosure">Read the details</Link>.</p>
    </section></>);
}
