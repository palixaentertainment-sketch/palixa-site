'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import Guard from '@/components/Guard';

const YEAR = 2026;
const START = '2026-01-01';
const END = '2026-12-31';

function number(value) {
  return new Intl.NumberFormat().format(Number(value) || 0);
}

function WrappedExperience() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [slide, setSlide] = useState(0);
  const [reader, setReader] = useState({ books: [], chapters: 0, activeDays: 0, topBook: null });
  const [author, setAuthor] = useState({ books: 0, chapters: 0, reads: 0, topBook: null });
  const isAuthor = profile?.role === 'author' || profile?.role === 'admin';

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;

    async function loadWrapped() {
      setLoading(true);
      setError('');
      try {
        const activityResult = await supabase
          .from('reading_activity')
          .select('book_id,chapter_id,activity_date')
          .eq('user_id', user.id)
          .gte('activity_date', START)
          .lte('activity_date', END);

        if (activityResult.error) throw activityResult.error;
        const activity = activityResult.data || [];
        const bookCounts = new Map();
        const chapters = new Set();
        const days = new Set();
        activity.forEach((row) => {
          if (row.book_id) bookCounts.set(row.book_id, (bookCounts.get(row.book_id) || 0) + 1);
          if (row.chapter_id) chapters.add(row.chapter_id);
          if (row.activity_date) days.add(String(row.activity_date).slice(0, 10));
        });

        const bookIds = [...bookCounts.keys()];
        let topBook = null;
        if (bookIds.length) {
          const booksResult = await supabase
            .from('books')
            .select('id,title,cover_url,author_id,reads,status')
            .in('id', bookIds)
            .eq('status', 'published');
          if (booksResult.error) throw booksResult.error;
          const bookById = new Map((booksResult.data || []).map((book) => [book.id, book]));
          const ranked = [...bookCounts.entries()]
            .map(([id, count]) => ({ book: bookById.get(id), count }))
            .filter((item) => item.book)
            .sort((a, b) => b.count - a.count);
          topBook = ranked[0] ? { ...ranked[0].book, activityCount: ranked[0].count } : null;
          const visibleBooks = ranked.map((item) => item.book);
          if (!cancelled) setReader({ books: visibleBooks, chapters: chapters.size, activeDays: days.size, topBook });
        } else if (!cancelled) {
          setReader({ books: [], chapters: chapters.size, activeDays: days.size, topBook: null });
        }

        if (isAuthor) {
          const authoredResult = await supabase
            .from('books')
            .select('id,title,cover_url,reads,status')
            .eq('author_id', user.id)
            .eq('status', 'published');
          if (authoredResult.error) throw authoredResult.error;
          const authoredBooks = authoredResult.data || [];
          const authoredIds = authoredBooks.map((book) => book.id);
          let chapterCount = 0;
          if (authoredIds.length) {
            const chapterResult = await supabase
              .from('chapters')
              .select('id')
              .in('book_id', authoredIds)
              .eq('status', 'published');
            if (chapterResult.error) throw chapterResult.error;
            chapterCount = (chapterResult.data || []).length;
          }
          const topAuthored = [...authoredBooks].sort((a, b) => (Number(b.reads) || 0) - (Number(a.reads) || 0))[0] || null;
          if (!cancelled) setAuthor({
            books: authoredBooks.length,
            chapters: chapterCount,
            reads: authoredBooks.reduce((sum, book) => sum + (Number(book.reads) || 0), 0),
            topBook: topAuthored,
          });
        }
      } catch (err) {
        console.error('[Palixia Wrapped] Could not load recap:', err);
        if (!cancelled) setError('We could not load all of your 2026 activity. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadWrapped();
    return () => { cancelled = true; };
  }, [user?.id, isAuthor]);

  const slides = useMemo(() => {
    const items = [
      { key: 'intro', label: 'Your year' },
      { key: 'reader', label: 'Reading journey' },
      { key: 'favourite', label: 'Your top read' },
    ];
    if (isAuthor) items.push({ key: 'author', label: 'Your author year' });
    items.push({ key: 'finish', label: 'The finale' });
    return items;
  }, [isAuthor]);

  function next() { setSlide((current) => Math.min(slides.length - 1, current + 1)); }
  function previous() { setSlide((current) => Math.max(0, current - 1)); }

  if (loading) {
    return <main className="wrapped-shell"><div className="wrapped-loading"><span className="wrapped-mark">✦</span><p>Gathering your year in stories…</p></div></main>;
  }

  const current = slides[slide]?.key;
  const displayName = profile?.name || profile?.username || 'Reader';

  return (
    <main className="wrapped-shell">
      <header className="wrapped-topbar">
        <Link href="/" className="wrapped-brand"><span>✦</span> PALIXIA</Link>
        <span className="wrapped-year">YEAR IN STORIES · {YEAR}</span>
        <Link href="/profile" className="wrapped-exit">Close</Link>
      </header>

      <section className="wrapped-stage" aria-label="Your Palixia Wrapped">
        <div className="wrapped-progress" aria-label={'Slide ' + (slide + 1) + ' of ' + slides.length}>
          {slides.map((item, index) => <span key={item.key} className={index <= slide ? 'active' : ''} />)}
        </div>

        {error && <div className="wrapped-error" role="alert">{error}</div>}

        {current === 'intro' && (
          <article className="wrapped-panel wrapped-intro">
            <span className="wrapped-kicker">A YEAR OF STORIES · 2026</span>
            <div className="wrapped-open-book" aria-hidden="true"><span>✧</span><span>✧</span><b>✦</b></div>
            <p className="wrapped-overline">YOUR PALIXIA YEAR</p>
            <h1>Every story<br /><em>left a mark.</em></h1>
            <p className="wrapped-lead">Hi {displayName.split(' ')[0]}, here's a look back at the stories you found, the pages you turned and the year you made on Palixia.</p>
            <button className="wrapped-primary" onClick={next}>Unwrap your year <span>→</span></button>
          </article>
        )}

        {current === 'reader' && (
          <article className="wrapped-panel">
            <span className="wrapped-kicker">CHAPTER 01 · YOUR READING JOURNEY</span>
            <p className="wrapped-overline">YOU MADE ROOM FOR STORIES</p>
            <h2>Your year<br /><em>in pages.</em></h2>
            <div className="wrapped-stat-grid">
              <div className="wrapped-stat"><strong>{number(reader.books.length)}</strong><span>Books explored</span></div>
              <div className="wrapped-stat"><strong>{number(reader.chapters)}</strong><span>Chapters opened</span></div>
              <div className="wrapped-stat"><strong>{number(reader.activeDays)}</strong><span>Days with reading activity</span></div>
            </div>
            <p className="wrapped-note">Every visit added another page to your Palixia story.</p>
          </article>
        )}

        {current === 'favourite' && (
          <article className="wrapped-panel wrapped-favourite">
            <span className="wrapped-kicker">CHAPTER 02 · YOUR MOST-RETURNED-TO STORY</span>
            <p className="wrapped-overline">THE BOOK THAT LED YOUR YEAR</p>
            {reader.topBook ? (
              <div className="wrapped-book-feature">
                <div className="wrapped-cover-frame"><img src={reader.topBook.cover_url} alt={reader.topBook.title + ' book cover'} /></div>
                <div className="wrapped-book-copy">
                  <span className="wrapped-book-label">YOUR TOP READ</span>
                  <h2>{reader.topBook.title}</h2>
                  <p>{number(reader.topBook.activityCount)} reading activity entries</p>
                </div>
              </div>
            ) : (
              <div className="wrapped-empty-book"><span>✧</span><h2>Your next favourite is waiting.</h2><p>Your reading journey will appear here as you read on Palixia.</p><Link href="/discover" className="wrapped-text-link">Explore stories →</Link></div>
            )}
          </article>
        )}

        {current === 'author' && (
          <article className="wrapped-panel">
            <span className="wrapped-kicker">CHAPTER 03 · YOUR AUTHOR YEAR</span>
            <p className="wrapped-overline">YOU PUT STORIES INTO THE WORLD</p>
            <h2>Your words<br /><em>found their way.</em></h2>
            <div className="wrapped-stat-grid">
              <div className="wrapped-stat"><strong>{number(author.books)}</strong><span>Published books</span></div>
              <div className="wrapped-stat"><strong>{number(author.chapters)}</strong><span>Published chapters</span></div>
              <div className="wrapped-stat"><strong>{number(author.reads)}</strong><span>Book reads recorded</span></div>
            </div>
            {author.topBook && <div className="wrapped-author-top"><img src={author.topBook.cover_url} alt={author.topBook.title + ' book cover'} /><span><small>MOST-READ BOOK</small><b>{author.topBook.title}</b></span></div>}
          </article>
        )}

        {current === 'finish' && (
          <article className="wrapped-panel wrapped-finish">
            <span className="wrapped-kicker">THAT WAS YOUR 2026</span>
            <div className="wrapped-finish-star">✦</div>
            <p className="wrapped-overline">ONE YEAR. MANY WORLDS.</p>
            <h2>Your story<br /><em>continues.</em></h2>
            <p className="wrapped-lead">Thank you for being part of Palixia. Here's to the stories still ahead.</p>
            <div className="wrapped-finish-summary">
              <span><b>{number(reader.books.length)}</b> books explored</span>
              {isAuthor && <span><b>{number(author.books)}</b> books published</span>}
              <span><b>{number(reader.chapters)}</b> chapters opened</span>
            </div>
            <button className="wrapped-primary" onClick={() => window.print()}>Save my Wrapped <span>↓</span></button>
            <p className="wrapped-footnote">PALIXIA.COM · READ · PUBLISH · CONNECT</p>
          </article>
        )}

        <div className="wrapped-controls">
          <button type="button" onClick={previous} disabled={slide === 0}>← Back</button>
          <span>{slide + 1} / {slides.length}</span>
          <button type="button" onClick={next} disabled={slide === slides.length - 1}>Next →</button>
        </div>
      </section>
      <p className="wrapped-disclaimer">Your recap uses reading and publishing activity recorded on Palixia during 2026.</p>
    </main>
  );
}

export default function PalixiaWrappedPage() {
  return <Guard><WrappedExperience /></Guard>;
}
