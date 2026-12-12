'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Cover from '@/components/Cover';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { formatBookTitle } from '@/lib/format';

export default function FeaturedBookHero({ book }) {
  const { user } = useAuth();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let cancelled = false;
    setSaved(false);
    setMessage('');
    if (!user || !book?.id) return () => { cancelled = true; };

    supabase.from('bookmarks')
      .select('id')
      .eq('user_id', user.id)
      .eq('book_id', book.id)
      .is('chapter_id', null)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.warn('[Palixia featured book] Saved state could not load:', error);
          return;
        }
        setSaved(Boolean(data));
      });

    return () => { cancelled = true; };
  }, [user?.id, book?.id]);

  async function toggleSave() {
    if (!user) {
      setMessage('Sign in to save this book to your library.');
      return;
    }
    if (saving || !book?.id) return;
    setSaving(true);
    setMessage('');
    const result = saved
      ? await supabase.from('bookmarks').delete().eq('user_id', user.id).eq('book_id', book.id).is('chapter_id', null)
      : await supabase.from('bookmarks').insert({ user_id: user.id, book_id: book.id, chapter_id: null });
    setSaving(false);
    if (result.error) {
      console.warn('[Palixia featured book] Save action failed:', result.error);
      setMessage('This book could not be updated right now. Please try again.');
      return;
    }
    setSaved(!saved);
  }

  if (!book?.id) return null;

  return (
    <section className="home-featured-book" aria-labelledby="home-featured-title">
      <div className="home-featured-heading">
        <span className="home-section-kicker">FEATURED ON PALIXIA</span>
      </div>
      <article className="home-featured-card">
        <div className="home-featured-cover">
          <Cover b={book} showTags={false} />
          <div className="home-featured-cover-shade" aria-hidden="true" />
          <div className="home-featured-actions">
            <Link className="home-featured-read" href={'/book/' + book.id}>▶ <span>Start reading</span></Link>
            <button className="home-featured-save" type="button" onClick={toggleSave} disabled={saving} aria-pressed={saved}>
              {saving ? 'Saving…' : saved ? '✓ Saved' : '＋ Save'}
            </button>
          </div>
        </div>
        <div className="home-featured-info">
          <span className="home-featured-genre">{book.genre_name || 'Featured story'}</span>
          <h2 id="home-featured-title">{formatBookTitle(book.title)}</h2>
          {book.author_name && <p>by {book.author_name}</p>}
        </div>
        {message && (
          <p className="home-featured-message" role="status">
            {message} {!user && <Link href="/login">Sign in</Link>}
          </p>
        )}
      </article>
    </section>
  );
}
