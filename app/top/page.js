'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';
import Cover from '@/components/Cover';
import { formatBookTitle, fmtNum } from '@/lib/format';

const WINDOWS = [
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'This month' },
  { key: 'all', label: 'All time' },
];

export default function TopRankedPage() {
  const [windowKey, setWindowKey] = useState('week');
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!configured) { setLoading(false); return; }
    let active = true;
    setLoading(true);
    supabase.rpc('top_ranked_books', { p_window: windowKey, p_limit: 20 })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.warn('[Palixia top ranked] Could not load rankings:', error);
          setBooks([]);
        } else {
          setBooks(data || []);
        }
        setLoading(false);
      });
    return () => { active = false; };
  }, [windowKey]);

  return (
    <main className="page wrap top-ranked-page">
      <header className="top-ranked-page-head">
        <Link className="top-ranked-back" href="/">← Home</Link>
        <span className="home-section-kicker top-ranked-kicker">THE PALIXIA CHARTS</span>
        <h1>Top ranked</h1>
        <p>Books readers have been spending time with.</p>
      </header>

      <div className="top-ranked-tabs" role="group" aria-label="Ranking period">
        {WINDOWS.map((item) => (
          <button
            type="button"
            key={item.key}
            className={windowKey === item.key ? 'active' : ''}
            aria-pressed={windowKey === item.key}
            onClick={() => setWindowKey(item.key)}
          >{item.label}</button>
        ))}
      </div>

      {loading ? (
        <p className="top-ranked-message" role="status">Loading rankings…</p>
      ) : books.length ? (
        <ol className="top-ranked-list">
          {books.map((book, index) => (
            <li className="top-ranked-list-item" key={book.id}>
              <span className={'top-ranked-list-number rank-' + (index + 1)}>{index + 1}</span>
              <Link className="top-ranked-list-cover" href={'/book/' + book.id} aria-label={'Open ' + book.title}>
                <Cover b={{ ...book, book_type: 'text' }} showTags={false} />
              </Link>
              <div className="top-ranked-list-details">
                <Link href={'/book/' + book.id} className="top-ranked-list-title">{formatBookTitle(book.title)}</Link>
                <span className="top-ranked-list-author">{book.author_name || 'Palixia author'}</span>
                <span className="top-ranked-list-meta">
                  {book.genre_name || 'Fiction'}
                  {book.is_new && <span className="top-ranked-new">New</span>}
                </span>
              </div>
              <span className="top-ranked-read-count">
                <b>{fmtNum(book.read_count || 0)}</b>
                <small>{Number(book.read_count) === 1 ? 'read' : 'reads'}</small>
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="top-ranked-message">{configured ? 'No recorded reads for this period yet.' : 'Palixia is not connected to its database yet.'}</p>
      )}
    </main>
  );
}
