'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import Guard from '@/components/Guard';

const YEAR = 2026;
// Wrapped is year-to-date. The end date is advanced as the year continues.
const START = '2026-01-01';
const END = new Date().getFullYear() === YEAR
  ? new Date().toISOString().slice(0, 10)
  : '2026-12-31';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function number(value) {
  return new Intl.NumberFormat().format(Number(value) || 0);
}

function getPersonality(stats) {
  if (!stats.books && !stats.chapters) {
    return { name: 'The Story Seeker', line: 'Your next great story is still out there.', symbol: '✧' };
  }
  if (stats.activeDays >= 30 && stats.books >= 5) {
    return { name: 'The World Hopper', line: 'One world was never going to be enough for you.', symbol: '✦' };
  }
  if (stats.chapters >= 30) {
    return { name: 'The Chapter Chaser', line: 'Once a story catches you, you keep turning pages.', symbol: '↗' };
  }
  if (stats.activeDays >= 10) {
    return { name: 'The Regular', line: 'You kept finding little moments for stories.', symbol: '☾' };
  }
  if (stats.books >= 3) {
    return { name: 'The Curious Explorer', line: 'You like discovering somewhere new to read.', symbol: '✧' };
  }
  return { name: 'The First-page Finder', line: 'Every reading journey begins with one story.', symbol: '✦' };
}

function WrappedExperience() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [slide, setSlide] = useState(0);
  const [saving, setSaving] = useState(false);
  const touchStartX = useRef(null);
  const [reader, setReader] = useState({
    books: [], featuredBook: null, mostReadAuthors: [], chapters: 0, activeDays: 0, totalEntries: 0,
    monthly: Array(12).fill(0), busiestMonth: null, busiestDay: null,
  });

  const isAdminPreview = typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('preview') === '1'
    && profile?.role === 'admin';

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
          .lte('activity_date', END)
          .order('activity_date', { ascending: true });

        if (activityResult.error) throw activityResult.error;
        const recordedActivity = activityResult.data || [];
        const bookIds = [...new Set(recordedActivity.map((row) => row.book_id).filter(Boolean))];

        // Wrapped is a reader recap, not an author dashboard. Exclude activity
        // for books owned by the signed-in user before calculating any totals.
        let books = [];
        if (bookIds.length) {
          const booksResult = await supabase
            .from('books')
            .select('id,title,cover_url,author_id,status')
            .in('id', bookIds)
            .eq('status', 'published');
          if (booksResult.error) throw booksResult.error;
          const bookById = new Map((booksResult.data || [])
            .filter((book) => book.author_id && book.author_id !== user.id)
            .map((book) => [book.id, book]));
          books = bookIds.map((id) => bookById.get(id)).filter(Boolean);
        }

        const eligibleBookIds = new Set(books.map((book) => book.id));
        const activity = recordedActivity.filter((row) => eligibleBookIds.has(row.book_id));
        const chapters = new Set(activity.map((row) => row.chapter_id).filter(Boolean));
        const days = new Set();
        const monthly = Array(12).fill(0);
        const dayCounts = new Map();

        activity.forEach((row) => {
          if (!row.activity_date) return;
          const date = String(row.activity_date).slice(0, 10);
          days.add(date);
          const month = Number(date.slice(5, 7)) - 1;
          if (month >= 0 && month < 12) monthly[month] += 1;
          dayCounts.set(date, (dayCounts.get(date) || 0) + 1);
        });

        const readCountsByBook = new Map();
        activity.forEach((row) => {
          if (row.book_id) readCountsByBook.set(row.book_id, (readCountsByBook.get(row.book_id) || 0) + 1);
        });
        const featuredBook = [...books]
          .sort((a, b) => (readCountsByBook.get(b.id) || 0) - (readCountsByBook.get(a.id) || 0))[0] || null;

        const authorReadCounts = new Map();
        books.forEach((book) => {
          if (!book.author_id) return;
          authorReadCounts.set(book.author_id, (authorReadCounts.get(book.author_id) || 0) + (readCountsByBook.get(book.id) || 0));
        });
        let mostReadAuthors = [];
        const authorIds = [...authorReadCounts.keys()].sort((a, b) => authorReadCounts.get(b) - authorReadCounts.get(a)).slice(0, 3);
        if (authorIds.length) {
          const authorsResult = await supabase
            .from('profiles')
            .select('id,name,username')
            .in('id', authorIds);
          if (authorsResult.error) throw authorsResult.error;
          const authorById = new Map((authorsResult.data || []).map((author) => [author.id, author]));
          mostReadAuthors = authorIds.map((id) => ({
            name: authorById.get(id)?.name || authorById.get(id)?.username || 'Palixia author',
            count: authorReadCounts.get(id) || 0,
          }));
        }

        if (isAdminPreview) {
          // Keep the covers tied to books this admin actually read; only the other recap figures are illustrative.
          if (!cancelled) {
            setReader({
              books, featuredBook, mostReadAuthors,
              chapters: 47,
              activeDays: 18,
              totalEntries: 63,
              monthly: [3, 5, 0, 7, 4, 9, 2, 8, 6, 5, 10, 4],
              busiestMonth: { name: 'Nov', entries: 10 },
              busiestDay: '2026-11-14',
            });
          }
          return;
        }

        const busiestMonthIndex = monthly.indexOf(Math.max(...monthly));
        const busiestMonth = monthly[busiestMonthIndex] > 0
          ? { name: MONTHS[busiestMonthIndex], entries: monthly[busiestMonthIndex] }
          : null;
        const busiestDayEntry = [...dayCounts.entries()].sort((a, b) => b[1] - a[1])[0];
        const busiestDay = busiestDayEntry ? busiestDayEntry[0] : null;

        if (!cancelled) {
          setReader({
            books, featuredBook, mostReadAuthors, chapters: chapters.size, activeDays: days.size,
            totalEntries: activity.length, monthly, busiestMonth, busiestDay,
          });
        }
      } catch (err) {
        console.error('[Palixia Wrapped] Could not load recap:', err);
        if (!cancelled) setError('We could not load your reading recap just yet. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadWrapped();
    return () => { cancelled = true; };
  }, [user?.id, isAdminPreview]);

  const personality = useMemo(() => getPersonality(reader), [reader]);
  const slides = [
    { key: 'intro', label: 'Your year' },
    { key: 'world', label: 'Your reading world' },
    { key: 'chapters', label: 'Chapter by chapter' },
    { key: 'rhythm', label: 'Your rhythm' },
    { key: 'personality', label: 'Your story personality' },
    { key: 'era', label: 'Your reading era' },
    { key: 'discoveries', label: 'Stories discovered' },
    { key: 'featured', label: 'Your most-read book' },
    { key: 'authors', label: 'Authors you read most' },
    { key: 'share', label: 'Your year in one frame' },
  ];

  function next() { setSlide((current) => Math.min(slides.length - 1, current + 1)); }
  function previous() { setSlide((current) => Math.max(0, current - 1)); }

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'ArrowRight') next();
      if (event.key === 'ArrowLeft') previous();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function handleTouchStart(event) {
    touchStartX.current = event.changedTouches?.[0]?.clientX ?? null;
  }

  function handleTouchEnd(event) {
    if (touchStartX.current === null) return;
    const delta = (event.changedTouches?.[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 55) (delta < 0 ? next : previous)();
  }

  async function saveWrappedCard() {
    if (saving) return;
    setSaving(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      const gradient = ctx.createLinearGradient(0, 0, 1080, 1350);
      gradient.addColorStop(0, '#211039');
      gradient.addColorStop(0.58, '#57318a');
      gradient.addColorStop(1, '#a98ad6');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, 1080, 1350);
      ctx.fillStyle = 'rgba(255,255,255,.07)';
      ctx.beginPath(); ctx.arc(950, 130, 280, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(60, 1240, 300, 0, Math.PI * 2); ctx.fill();

      const palixiaLogo = new Image();
      palixiaLogo.src = '/brand/palixia-logo-clean.svg';
      await palixiaLogo.decode();
      ctx.drawImage(palixiaLogo, 78, 38, 230, 116);
      ctx.fillStyle = '#eadfff';
      ctx.font = '600 23px Arial';
      ctx.fillText('YOUR YEAR IN STORIES  ·  ' + YEAR, 78, 178);

      const canvasHeading = hasPersonalName ? firstName + "'s" : 'My';
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 76px Georgia';
      ctx.fillText(canvasHeading, 78, 270);
      ctx.font = 'italic 70px Georgia';
      ctx.fillStyle = '#eadfff';
      ctx.fillText('reading year.', 78, 350);

      const stats = [
        [number(reader.books.length), 'BOOKS'],
        [number(reader.chapters), 'CHAPTERS'],
        [number(reader.activeDays), 'READING DAYS'],
      ];
      stats.forEach(([value, label], index) => {
        const x = 78 + index * 310;
        ctx.fillStyle = 'rgba(255,255,255,.13)';
        ctx.beginPath(); ctx.roundRect(x, 430, 280, 165, 22); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 58px Arial';
        ctx.fillText(value, x + 22, 510);
        ctx.fillStyle = '#eadfff';
        ctx.font = '600 19px Arial';
        ctx.fillText(label, x + 22, 552);
      });

      ctx.fillStyle = '#eadfff';
      ctx.font = '600 20px Arial';
      ctx.fillText('A BOOK FROM YOUR YEAR', 78, 690);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 34px Georgia';
      const bookTitle = reader.featuredBook?.title || 'More stories await';
      const bookLines = [];
      let bookLine = '';
      bookTitle.split(' ').forEach((word) => {
        const candidate = bookLine ? bookLine + ' ' + word : word;
        if (ctx.measureText(candidate).width > 900 && bookLine) {
          bookLines.push(bookLine);
          bookLine = word;
        } else bookLine = candidate;
      });
      if (bookLine) bookLines.push(bookLine);
      bookLines.slice(0, 2).forEach((line, index) => ctx.fillText(line, 78, 742 + index * 42));

      ctx.fillStyle = '#eadfff';
      ctx.font = '600 20px Arial';
      ctx.fillText('AUTHOR YOU READ MOST', 78, 860);
      ctx.fillStyle = '#ffffff';
      ctx.font = '600 36px Georgia';
      ctx.fillText(reader.mostReadAuthors[0]?.name || 'The Palixia writing community', 78, 915);

      ctx.fillStyle = 'rgba(255,255,255,.13)';
      ctx.beginPath(); ctx.roundRect(78, 990, 924, 150, 22); ctx.fill();
      ctx.fillStyle = '#eadfff';
      ctx.font = '600 19px Arial';
      ctx.fillText('YOUR STORY PERSONALITY', 108, 1040);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'italic 43px Georgia';
      ctx.fillText(personality.name, 108, 1100);

      ctx.fillStyle = '#eadfff';
      ctx.font = '600 22px Arial';
      ctx.fillText('READ  ·  PUBLISH  ·  CONNECT', 78, 1260);
      ctx.fillStyle = 'rgba(255,255,255,.72)';
      ctx.font = '18px Arial';
      ctx.fillText('Thank you for being part of Palixia.', 78, 1300);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Could not create the image.');
      const imageFile = new File([blob], 'palixia-wrapped-' + YEAR + '.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [imageFile] }) && navigator.share) {
        try {
          await navigator.share({ title: 'My Palixia Wrapped ' + YEAR, files: [imageFile] });
          return;
        } catch (shareError) {
          if (shareError?.name === 'AbortError') return;
        }
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'palixia-wrapped-' + YEAR + '.png';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (saveError) {
      console.error('[Palixia Wrapped] Could not save share card:', saveError);
      window.alert('We could not create your share image. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  if (profile?.role !== 'admin' || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('preview') !== '1')) {
    return <main className="wrapped-shell"><div className="wrapped-loading"><img className="wrapped-mark" src="/brand/palixia-logo-clean.svg" alt="Palixia" /><h1>Palixia Wrapped is being prepared.</h1><p>This private preview is currently available to the Palixia team only.</p><Link href="/" className="wrapped-text-link">Return to Palixia</Link></div></main>;
  }

  if (loading) {
    return <main className="wrapped-shell"><div className="wrapped-loading"><span className="wrapped-mark">✦</span><p>Gathering your year in stories…</p></div></main>;
  }

  const current = slides[slide].key;
  const metadata = user?.user_metadata || {};
  const displayName = (
    profile?.name ||
    profile?.full_name ||
    profile?.display_name ||
    profile?.first_name ||
    metadata.full_name ||
    metadata.name ||
    metadata.display_name ||
    metadata.first_name ||
    profile?.username ||
    metadata.username ||
    user?.email?.split('@')[0] ||
    'Reader'
  ).toString().trim();
  const firstName = displayName.split(/[\\s._-]+/)[0];
  const hasPersonalName = !['palixia', 'reader', 'user', ''].includes(displayName.toLowerCase());
  const shareName = hasPersonalName ? firstName + "'s Reading Year" : 'My Reading Year';
  const maxMonth = Math.max(1, ...reader.monthly);
  const hasActivity = reader.books.length > 0 || reader.chapters > 0;

  return (
    <main className="wrapped-shell">
      <header className="wrapped-topbar">
        <span className="wrapped-year">ADMIN TEST PREVIEW · SAMPLE STATS</span>
        <Link href="/" className="wrapped-brand"><img src="/brand/palixia-logo-clean.svg" alt="Palixia" /></Link>
        <span className="wrapped-year">YOUR YEAR IN STORIES · {YEAR}</span>
        <Link href="/profile" className="wrapped-exit">Close</Link>
      </header>

      <section className="wrapped-stage" aria-label="Your Palixia Wrapped" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <div className="wrapped-progress" aria-label={'Slide ' + (slide + 1) + ' of ' + slides.length}>
          {slides.map((item, index) => <span key={item.key} className={index <= slide ? 'active' : ''} />)}
        </div>
        {error && <div className="wrapped-error" role="alert">{error}</div>}

        {current === 'intro' && (
          <article className="wrapped-panel wrapped-intro">
            <span className="wrapped-kicker">PALIXIA PRESENTS · {YEAR}</span>
            <div className="wrapped-intro-logo"><img src="/brand/palixia-logo-clean.svg" alt="Palixia" /></div>
            <p className="wrapped-overline">A LITTLE LOOK BACK, {firstName.toUpperCase()}</p>
            <h1>Your year<br /><em>in stories.</em></h1>
            <p className="wrapped-lead">The books you discovered, the chapters you opened and the moments you made for reading. This is your Palixia story so far.</p>
            <button className="wrapped-primary" onClick={next}>Let's unwrap it <span>→</span></button>
          </article>
        )}

        {current === 'world' && (
          <article className="wrapped-panel wrapped-world-slide">
            <span className="wrapped-kicker">01 / YOUR READING WORLD</span>
            <p className="wrapped-overline">HOW MANY WORLDS DID YOU VISIT?</p>
            <div className="wrapped-big-number">{number(reader.books.length)}</div>
            <h2>books explored<br /><em>this year.</em></h2>
            <p className="wrapped-lead">{reader.books.length ? 'Every book was a door into somewhere new.' : 'Your next story is waiting to be discovered.'}</p>
            <div className="wrapped-orbit" aria-hidden="true"><i /><i /><i /><b>✦</b></div>
          </article>
        )}

        {current === 'chapters' && (
          <article className="wrapped-panel wrapped-chapters-slide">
            <span className="wrapped-kicker">02 / CHAPTER BY CHAPTER</span>
            <p className="wrapped-overline">JUST ONE MORE CHAPTER…</p>
            <div className="wrapped-chapter-number">{number(reader.chapters)}</div>
            <h2>chapters opened.</h2>
            <p className="wrapped-lead">That's {number(reader.chapters)} little invitations to stay a bit longer in another world.</p>
            <div className="wrapped-page-stack" aria-hidden="true"><span /><span /><span /><b>✧</b></div>
          </article>
        )}

        {current === 'rhythm' && (
          <article className="wrapped-panel">
            <span className="wrapped-kicker">03 / YOUR READING RHYTHM</span>
            <p className="wrapped-overline">YOU MADE TIME FOR STORIES</p>
            <h2>Your reading<br /><em>had a rhythm.</em></h2>
            <div className="wrapped-stat-grid">
              <div className="wrapped-stat"><strong>{number(reader.activeDays)}</strong><span>Days active</span></div>
              <div className="wrapped-stat"><strong>{number(reader.totalEntries)}</strong><span>Reading activity entries</span></div>
            </div>
            <div className="wrapped-rhythm-note">
              {reader.busiestMonth
                ? <><span>YOUR BUSIEST MONTH</span><b>{reader.busiestMonth.name}</b><small>{number(reader.busiestMonth.entries)} recorded reading activities</small></>
                : <><span>YOUR READING YEAR</span><b>Ready when you are</b><small>Your activity will appear here as you read.</small></>}
            </div>
          </article>
        )}

        {current === 'personality' && (
          <article className="wrapped-panel wrapped-personality">
            <span className="wrapped-kicker">04 / THE WAY YOU READ</span>
            <div className="wrapped-personality-symbol">{personality.symbol}</div>
            <p className="wrapped-overline">YOUR PALIXIA STORY PERSONALITY</p>
            <h2><em>{personality.name}</em></h2>
            <p className="wrapped-lead">{personality.line}</p>
            <p className="wrapped-small-note">A playful title based on the reading activity recorded on your account this year.</p>
          </article>
        )}

        {current === 'era' && (
          <article className="wrapped-panel">
            <span className="wrapped-kicker">05 / YOUR READING ERA</span>
            <p className="wrapped-overline">A YEAR, IN LITTLE READING MOMENTS</p>
            <h2>Your story<br /><em>through the months.</em></h2>
            <div className="wrapped-month-chart">
              {reader.monthly.map((count, index) => (
                <div className="wrapped-month-column" key={MONTHS[index]}>
                  <span className="wrapped-month-value">{count ? number(count) : ''}</span>
                  <div className="wrapped-month-track"><i style={{ height: (count ? Math.max(7, (count / maxMonth) * 100) : 3) + '%' }} /></div>
                  <small>{MONTHS[index]}</small>
                </div>
              ))}
            </div>
            <p className="wrapped-note">{reader.busiestMonth ? reader.busiestMonth.name + ' was your most active reading month.' : 'Your monthly reading timeline will grow as you explore Palixia.'}</p>
          </article>
        )}

        {current === 'discoveries' && (
          <article className="wrapped-panel wrapped-discoveries">
            <span className="wrapped-kicker">06 / STORIES YOU DISCOVERED</span>
            <p className="wrapped-overline">THE WORLDS YOU STEPPED INTO</p>
            <h2>Look where<br /><em>stories took you.</em></h2>
            {reader.books.filter((book) => book.id !== reader.featuredBook?.id).length ? (
              <div className="wrapped-discovery-grid">
                {reader.books.filter((book) => book.id !== reader.featuredBook?.id).slice(0, 6).map((book) => (
                  <div className="wrapped-discovery-book" key={book.id}>
                    {book.cover_url
                      ? <img src={book.cover_url} alt={book.title + ' cover'} />
                      : <div className="wrapped-cover-placeholder">✦</div>}
                    <span>{book.title}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="wrapped-empty-book"><span>✧</span><h2>Your bookshelf is waiting.</h2><p>When you explore books on Palixia, you'll find them gathered here.</p><Link href="/discover" className="wrapped-text-link">Discover your next story →</Link></div>
            )}
            {reader.books.filter((book) => book.id !== reader.featuredBook?.id).length > 6 && <p className="wrapped-note">And {number(reader.books.filter((book) => book.id !== reader.featuredBook?.id).length - 6)} more stories along the way.</p>}
          </article>
        )}

        {current === 'featured' && (
          <article className="wrapped-panel wrapped-most-read-slide">
            <span className="wrapped-kicker">07 / YOUR MOST-READ BOOK</span>
            <p className="wrapped-overline">THE STORY THAT STAYED WITH YOU</p>
            <h2 className="wrapped-most-read-heading">Your reading year<br /><em>had a favourite.</em></h2>
            {reader.featuredBook ? (
              <div className="wrapped-most-read-card">
                <div className="wrapped-most-read-halo" aria-hidden="true"></div>
                <div className="wrapped-most-read-cover">
                  {reader.featuredBook.cover_url
                    ? <img src={reader.featuredBook.cover_url} alt={reader.featuredBook.title + ' cover'} />
                    : <span>✦</span>}
                </div>
                <div className="wrapped-most-read-caption">
                  <span>YOUR MOST-READ BOOK OF 2026</span>
                  <h3>{reader.featuredBook.title}</h3>
                  <p>Out of all the stories you explored, this is the one that appeared most in your reading activity.</p>
                </div>
              </div>
            ) : (
              <div className="wrapped-empty-book">
                <span>✧</span>
                <h2>Your next favourite is waiting.</h2>
                <p>Keep exploring stories on Palixia and your reading highlights will grow.</p>
                <Link href="/discover" className="wrapped-text-link">Discover a story →</Link>
              </div>
            )}
          </article>
        )}

        {current === 'authors' && (
          <article className="wrapped-panel wrapped-authors-slide">
            <span className="wrapped-kicker">08 / THE AUTHORS BEHIND YOUR YEAR</span>
            <p className="wrapped-overline">THE WRITERS WHOSE STORIES YOU SPENT TIME WITH</p>
            <h2>Authors you read<br /><em>most this year.</em></h2>
            {reader.mostReadAuthors.length ? (
              <div className="wrapped-author-ranking">
                {reader.mostReadAuthors.map((author, index) => (
                  <div className="wrapped-author-rank" key={author.name}>
                    <span className="wrapped-author-number">0{index + 1}</span>
                    <div className="wrapped-author-details">
                      <strong>{author.name}</strong>
                      <small>{number(author.count)} recorded reading activities</small>
                    </div>
                    <span className="wrapped-author-star" aria-hidden="true">{index === 0 ? '✦' : '✧'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="wrapped-empty-book">
                <span>✧</span>
                <h2>Your authors will appear here.</h2>
                <p>As you read more stories on Palixia, the authors you spend the most time reading will be gathered here.</p>
              </div>
            )}
            <p className="wrapped-small-note">Ranked using recorded reading activity from books by other Palixia authors.</p>
          </article>
        )}

        {current === 'share' && (
          <article className="wrapped-panel wrapped-finish">
            <span className="wrapped-kicker">YOUR PALIXIA WRAPPED · {YEAR}</span>
            <p className="wrapped-overline">THIS WAS YOUR YEAR IN STORIES</p>
            <h2>{hasActivity ? 'A reader with' : 'Every reader starts'}<br /><em>{hasActivity ? 'a story to tell.' : 'somewhere.'}</em></h2>
            <div className="wrapped-share-card">
              <div className="wrapped-share-brand"><img src="/brand/palixia-logo-clean.svg" alt="Palixia" /></div>
              <div className="wrapped-share-name">{shareName} · {YEAR}</div>
              <div className="wrapped-share-stats">
                <span><b>{number(reader.books.length)}</b> books</span>
                <span><b>{number(reader.chapters)}</b> chapters</span>
                <span><b>{number(reader.activeDays)}</b> active days</span>
              </div>
              <div className="wrapped-share-feature">
                <span>ONE BOOK FROM YOUR YEAR</span>
                <strong>{reader.featuredBook?.title || 'More stories await'}</strong>
              </div>
              <div className="wrapped-share-feature">
                <span>AUTHOR YOU READ MOST</span>
                <strong>{reader.mostReadAuthors[0]?.name || 'The Palixia writing community'}</strong>
              </div>
              <div className="wrapped-share-personality">{personality.symbol} {personality.name}</div>
              <small>READ · PUBLISH · CONNECT</small>
            </div>
            <button className="wrapped-primary" onClick={saveWrappedCard} disabled={saving}>{saving ? "Preparing your card…" : "Save my Wrapped"} <span>↓</span></button>
            <p className="wrapped-footnote">THANK YOU FOR BEING PART OF PALIXIA 💜</p>
          </article>
        )}

        <div className="wrapped-controls">
          <button type="button" onClick={previous} disabled={slide === 0}>← Back</button>
          <span>{slide + 1} / {slides.length}</span>
          <button type="button" onClick={next} disabled={slide === slides.length - 1}>Next →</button>
        </div>
      </section>
      <p className="wrapped-disclaimer">Your recap reflects reading activity recorded on Palixia from January 1 to {END} {YEAR}. Activity not recorded by the platform is not included.</p>
    </main>
  );
}

export default function PalixiaWrappedPage() {
  return <Guard><WrappedExperience /></Guard>;
}
