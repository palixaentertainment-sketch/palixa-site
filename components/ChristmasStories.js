'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';
import BookCard from '@/components/BookCard';

const CHRISTMAS_TAG = 'Christmas Special';
const FIELDS = 'id,author_id,title,description,cover_url,book_type,tags,reads,featured,is_sample,created_at,genre_id,genre_name,genre_slug,author_name,author_username,author_avatar,story_status';

export default function ChristmasStories({ showEmpty = false }) {
  const [stories, setStories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    if (!configured) {
      setLoading(false);
      return () => { cancelled = true; };
    }

    supabase.from('book_cards')
      .select(FIELDS)
      .contains('tags', [CHRISTMAS_TAG])
      .order('created_at', { ascending: false })
      .limit(12)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.warn('[Palixia Christmas] Stories could not load:', error);
          setStories([]);
        } else {
          setStories(data || []);
        }
        setLoading(false);
      });

    return () => { cancelled = true; };
  }, []);

  return (
    <section className="christmas-stories-section" aria-labelledby="christmas-stories-title">
      <div className="sechead">
        <div>
          <p className="mono" style={{ color: '#a879d8', marginBottom: '.35rem' }}>✦ A FESTIVE READING COLLECTION</p>
          <h2 className="h2" id="christmas-stories-title">Christmas Stories</h2>
          <p className="fine">A little festive magic, a lot of stories worth sharing.</p>
        </div>
        <Link href="/christmas" className="christmas-see-all">Explore the collection <span aria-hidden="true">→</span></Link>
      </div>

      {loading ? (
        <p className="muted">Finding Christmas stories…</p>
      ) : stories.length ? (
        <div className="shelf">
          {stories.slice(0, 6).map((book) => <BookCard key={book.id} b={book} />)}
        </div>
      ) : (
        <div className="christmas-empty">
          <span aria-hidden="true" className="christmas-empty-star">✧</span>
          <div>
            <h3>The Christmas collection is taking shape.</h3>
            <p>We’re making room for festive stories from writers across the Palixia community. Have a Christmas story? Add the <strong>Christmas Special</strong> tag when publishing so readers can find it here.</p>
            <Link href="/dashboard" className="christmas-submit-link">Prepare a Christmas story <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      )}
    </section>
  );
}
