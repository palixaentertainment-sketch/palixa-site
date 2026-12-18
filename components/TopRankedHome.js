'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';
import Cover from '@/components/Cover';
import { formatBookTitle } from '@/lib/format';

function RankBadge({ rank }) {
  return <span className={'top-ranked-badge rank-' + rank}>{rank}</span>;
}

export default function TopRankedHome() {
  const [books, setBooks] = useState([]);

  useEffect(() => {
    if (!configured) return;
    let active = true;
    supabase.rpc('top_ranked_books', { p_window: 'week', p_limit: 10 })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.warn('[Palixia top ranked] Could not load weekly rankings:', error);
          return;
        }
        setBooks(data || []);
      });
    return () => { active = false; };
  }, []);

  if (!books.length) return null;

  return (
    <section className="home-shelf-section top-ranked-home" aria-labelledby="top-ranked-heading">
      <div className="sechead">
        <div>
          <span className="home-section-kicker top-ranked-kicker">MOST READ THIS WEEK</span>
          <h2 className="h2" id="top-ranked-heading">Top ranked</h2>
        </div>
        <Link href="/top">See all</Link>
      </div>
      <ol className="top-ranked-shelf">
        {books.map((book, index) => (
          <li className="top-ranked-card" key={book.id}>
            <Link href={'/book/' + book.id} aria-label={'Rank ' + (index + 1) + ': ' + book.title}>
              <span className="top-ranked-cover">
                <Cover b={{ ...book, book_type: 'text' }} showTags={false} />
                <RankBadge rank={index + 1} />
              </span>
              <span className="top-ranked-book-title">{formatBookTitle(book.title)}</span>
            </Link>
            <span className="top-ranked-genre">{book.genre_name || 'Fiction'}</span>
            {book.is_new && <span className="top-ranked-new top-ranked-home-new">New</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
