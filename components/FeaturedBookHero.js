'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Cover from '@/components/Cover';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { formatBookTitle } from '@/lib/format';

export default function FeaturedBookHero({ books = [] }) {
  const { user } = useAuth();
  const slidesRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const book = books[activeIndex] || books[0];
  const bookKey = books.map((item) => item.id).join('|');

  useEffect(() => {
    setActiveIndex(0);
    if (slidesRef.current) slidesRef.current.scrollTo({ left: 0 });
  }, [bookKey]);

  useEffect(() => {
    if (books.length < 2 || paused) return undefined;
    const timer = window.setInterval(() => {
      const next = (activeIndex + 1) % books.length;
      slidesRef.current?.scrollTo({ left: next * (slidesRef.current?.clientWidth || 0), behavior: 'smooth' });
      setActiveIndex(next);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [activeIndex, books.length, paused]);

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
          console.warn('[Palixia featured carousel] Saved state could not load:', error);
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
      console.warn('[Palixia featured carousel] Save action failed:', result.error);
      setMessage('This book could not be updated right now. Please try again.');
      return;
    }
    setSaved(!saved);
  }

  function handleScroll() {
    const container = slidesRef.current;
    if (!container) return;
    const next = Math.max(0, Math.min(books.length - 1, Math.round(container.scrollLeft / container.clientWidth)));
    setActiveIndex((current) => current === next ? current : next);
  }

  function goToSlide(index) {
    slidesRef.current?.scrollTo({ left: index * (slidesRef.current?.clientWidth || 0), behavior: 'smooth' });
    setActiveIndex(index);
  }

  if (!books.length) return null;

  return (
    <section className="home-featured-wrap" aria-label="Featured stories">
      <div
        className="home-featured-carousel"
        ref={slidesRef}
        onScroll={handleScroll}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        {books.map((item, index) => (
          <article className="home-featured-slide" key={item.id}>
            {item.cover_url && (
              /^https:\/\/[^/]+\.supabase\.co\/storage\/v1\//i.test(item.cover_url) ? (
                <Image
                  className="home-featured-backdrop"
                  src={item.cover_url}
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="100vw"
                  quality={45}
                  priority={index === 0}
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="home-featured-backdrop" src={item.cover_url} alt="" aria-hidden="true" loading="lazy" decoding="async" />
              )
            )}
            <div className="home-featured-copy">
              <span className="home-featured-tag">{item.genre_name || 'Featured story'}</span>
              <h2>{formatBookTitle(item.title)}</h2>
              {item.author_name && <p className="home-featured-author">by {item.author_name}</p>}
              {item.description && <p className="home-featured-description">{item.description}</p>}
              <div className="home-featured-actions">
                <Link className="home-featured-read" href={'/book/' + item.id}>▶ Start reading</Link>
                <button className="home-featured-save" type="button" onClick={toggleSave} disabled={saving} aria-pressed={saved}>
                  {saving ? 'Saving…' : saved ? 'Saved' : '＋ Save'}
                </button>
              </div>
              {book?.id === item.id && message && (
                <p className="home-featured-message" role="status">
                  {message} {!user && <Link href="/login">Sign in</Link>}
                </p>
              )}
            </div>
            <div className="home-featured-art">
              <Cover b={item} showTags={false} />
            </div>
          </article>
        ))}
      </div>
      {books.length > 1 && (
        <div className="home-featured-dots" aria-label="Choose featured story">
          {books.map((item, index) => (
            <button
              key={item.id}
              type="button"
              className={index === activeIndex ? 'is-active' : ''}
              aria-label={'Show slide ' + (index + 1) + ': ' + item.title}
              aria-current={index === activeIndex ? 'true' : undefined}
              onClick={() => goToSlide(index)}
            />
          ))}
        </div>
      )}

    </section>
  );
}
