'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { fmtNum, typeLabel, formatBookTitle } from '@/lib/format';
import Guard from '@/components/Guard';
import Cover from '@/components/Cover';
import Empty from '@/components/Empty';
import PromoKit from '@/components/PromoKit';
import './dashboard.css';

const FILTERS = ['All', 'Published', 'Ongoing', 'Completed', 'Draft'];
const MILESTONES = [5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];

function Icon({ name }) {
  const common = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
  if (name === 'eye') return <svg {...common}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>;
  if (name === 'heart') return <svg {...common}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg>;
  if (name === 'mark') return <svg {...common}><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" /></svg>;
  if (name === 'page') return <svg {...common}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></svg>;
  if (name === 'comment') return <svg {...common}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>;
  return <svg {...common}><path d="M12 5v14M5 12h14" /></svg>;
}

function bookStoryStatus(book) {
  const value = String(book.story_status || 'ongoing').toLowerCase();
  if (value === 'completed') return 'Completed';
  if (value === 'hiatus') return 'Hiatus';
  return 'Ongoing';
}

function publicationStatus(book) {
  const value = String(book.status || '').toLowerCase();
  if (value === 'published') return 'Published';
  if (value === 'draft') return 'Draft';
  return 'Unpublished';
}


const WORD_JOURNEY_BADGES = [
  { at: 5000, label: '5K', name: 'First spark', msg: 'First spark. 5,000 words written.', icon: 'M4 20l4-1 10-10-3-3L5 16z', sparks: 8, confetti: 0, rings: 1, palette: ['#7F77DD', '#AFA9EC'] },
  { at: 20000, label: '20K', name: 'Building', msg: 'Building momentum. 20,000 words in.', icon: 'M6 4h11a1 1 0 011 1v14a1 1 0 01-1 1H6z M9 8h6 M9 12h6', sparks: 14, confetti: 0, rings: 1, palette: ['#534AB7', '#7F77DD', '#AFA9EC'] },
  { at: 50000, label: '50K', name: 'Novel', msg: 'Novel length. 50,000 words, a full novel.', icon: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z M8 7h7', sparks: 18, confetti: 12, rings: 1, palette: ['#FAC775', '#D4A017', '#7F77DD'] },
  { at: 100000, label: '100K', name: 'Epic', msg: 'Epic. 100,000 words and counting.', icon: 'M4 18h16M5 8l4 4 3-6 3 6 4-4-2 10H7z', sparks: 24, confetti: 24, rings: 1, palette: ['#FAC775', '#D4A017', '#5DCAA5', '#7F77DD'] },
  { at: 250000, label: '250K', name: 'Saga', msg: 'Saga. 250,000 words. Few writers get here.', icon: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z', sparks: 32, confetti: 42, rings: 2, palette: ['#FAC775', '#D4A017', '#5DCAA5', '#F0997B', '#7F77DD'] },
];

function WordJourneyMilestones({ user }) {
  const cardRef = useRef(null);
  const runningRef = useRef(false);
  const [displayTier, setDisplayTier] = useState(0);
  const [popTier, setPopTier] = useState(0);
  const [banner, setBanner] = useState(null);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;

    const sleep = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

    function celebrate(tier) {
      const card = cardRef.current;
      if (!card) return;
      const badge = card.querySelectorAll('.wj-b')[tier - 1];
      const icon = badge?.querySelector('.wj-ic');
      if (!icon) return;

      const milestone = WORD_JOURNEY_BADGES[tier - 1];
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotion) return;

      const rings = icon.querySelectorAll('.wj-ring');
      rings.forEach((ring) => ring.classList.remove('go'));
      void icon.offsetWidth;
      rings[0]?.classList.add('go');
      if (milestone.rings > 1) rings[1]?.classList.add('go');

      const cardRect = card.getBoundingClientRect();
      const iconRect = icon.getBoundingClientRect();
      const centerX = iconRect.left - cardRect.left + iconRect.width / 2;
      const centerY = iconRect.top - cardRect.top + iconRect.height / 2;
      const made = [];

      for (let i = 0; i < milestone.sparks; i += 1) {
        const spark = document.createElement('span');
        spark.className = 'wj-sp';
        spark.style.left = centerX + 'px';
        spark.style.top = centerY + 'px';
        const angle = (Math.PI * 2 * i) / milestone.sparks;
        const distance = 44 + Math.random() * (30 + (tier - 1) * 14);
        spark.style.setProperty('--x', Math.round(Math.cos(angle) * distance) + 'px');
        spark.style.setProperty('--y', Math.round(Math.sin(angle) * distance) + 'px');
        spark.style.background = milestone.palette[i % milestone.palette.length];
        card.appendChild(spark);
        made.push(spark);
      }

      for (let i = 0; i < milestone.confetti; i += 1) {
        const piece = document.createElement('span');
        piece.className = 'wj-cf';
        piece.style.left = Math.random() * 100 + '%';
        piece.style.background = milestone.palette[i % milestone.palette.length];
        piece.style.setProperty('--r', Math.random() * 720 - 360 + 'deg');
        piece.style.animationDuration = 2 + Math.random() * 1.6 + 's';
        piece.style.animationDelay = Math.random() * 0.8 + 's';
        card.appendChild(piece);
        made.push(piece);
      }

      window.setTimeout(() => made.forEach((element) => element.remove()), 4200);
      if (tier === 5) {
        const journeyCard = card.closest('.wj-card') || card;
        journeyCard.classList.remove('wj-card-flash');
        void journeyCard.offsetWidth;
        journeyCard.classList.add('wj-card-flash');
        window.setTimeout(() => journeyCard.classList.remove('wj-card-flash'), 1250);
      }
    }

    async function loadMilestones() {
      if (!active || runningRef.current) return;
      runningRef.current = true;
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;
        if (!token || !active) return;

        const response = await fetch('/api/writer/milestones', {
          headers: { Authorization: 'Bearer ' + token },
          cache: 'no-store',
        });
        if (!response.ok) return;
        const data = await response.json();
        if (!active) return;

        const seen = Math.max(0, Math.min(5, Number(data.seen) || 0));
        const unlocked = Math.max(seen, Math.min(5, Number(data.unlocked) || 0));
        setDisplayTier(seen);

        for (let tier = seen + 1; tier <= unlocked; tier += 1) {
          if (!active) break;
          const claimResponse = await fetch('/api/writer/milestones/seen', {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + token,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ tier }),
            cache: 'no-store',
          });
          const claimData = await claimResponse.json().catch(() => ({}));
          if (!claimResponse.ok) break;

          if (!claimData.claimed) {
            if (active) setDisplayTier(Math.max(seen, Math.min(5, Number(claimData.seen) || 0)));
            break;
          }

          setDisplayTier(tier);
          setPopTier(tier);
          setBanner({ tier, message: WORD_JOURNEY_BADGES[tier - 1].msg });
          window.setTimeout(() => setPopTier((current) => current === tier ? 0 : current), 750);
          celebrate(tier);
          await sleep(2600);
        }
      } catch {
        // A temporary network failure should not affect earned milestones.
      } finally {
        runningRef.current = false;
      }
    }

    loadMilestones();
    const interval = window.setInterval(loadMilestones, 15000);
    const onFocus = () => loadMilestones();
    const onVisibility = () => { if (!document.hidden) loadMilestones(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [user]);

  return (
    <div className="wj-milestones" ref={cardRef}>
      <div className="wj-badges" id="wjBadges" aria-label="Published word milestones">
        {WORD_JOURNEY_BADGES.map((milestone, index) => {
          const tier = index + 1;
          const earned = displayTier >= tier;
          return (
            <div
              className={'wj-b t' + tier + (earned ? ' on' : '') + (popTier === tier ? ' pop' : '')}
              key={milestone.at}
              aria-label={milestone.label + ' words, ' + milestone.name + (earned ? ', unlocked' : ', locked')}
            >
              <div className="wj-ic">
                <span className="wj-ring" />
                <span className="wj-ring r2" />
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={milestone.icon} /></svg>
              </div>
              <p>{milestone.label}</p>
              <span className="wj-n">{milestone.name}</span>
            </div>
          );
        })}
      </div>
      {banner && (
        <div className={'wj-banner ' + (banner.tier >= 3 ? 'hi' : 'lo')} role="status" aria-live="polite">
          Milestone unlocked: {banner.message}
        </div>
      )}
    </div>
  );
}

function Dashboard() {
  const { user, profile } = useAuth();
  const [books, setBooks] = useState(null);
  const [stats, setStats] = useState(null);
  const [publishedWords, setPublishedWords] = useState(null);
  const [saves, setSaves] = useState({});
  const [commentCount, setCommentCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [activeTab, setActiveTab] = useState('ov');
  const [filter, setFilter] = useState('All');

  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      const [bookResult, statsResult, savesResult, wordResult] = await Promise.all([
        supabase.from('books')
          .select('id,title,cover_url,book_type,status,story_status,reads,read_adjustment,is_sample,like_count,chapters(id,status,like_count)')
          .eq('author_id', user.id)
          .order('updated_at', { ascending: false }),
        supabase.rpc('author_stats', { p_author: user.id }),
        supabase.rpc('book_saves'),
        supabase.rpc('author_published_word_count'),
      ]);

      if (!alive) return;
      if (bookResult.error) {
        setFailed(true);
        setBooks([]);
        return;
      }

      const loadedBooks = bookResult.data || [];
      setBooks(loadedBooks);
      setStats(statsResult.error ? null : statsResult.data || null);
      if (!wordResult.error) setPublishedWords(Number(wordResult.data || 0));

      const saveMap = {};
      (savesResult.data || []).forEach((row) => {
        saveMap[row.book_id] = Number(row.saves || 0);
      });
      setSaves(saveMap);

      const chapterIds = loadedBooks.filter((book) => book.status === 'published').flatMap((book) => (book.chapters || []).filter((chapter) => chapter.status === 'published').map((chapter) => chapter.id));
      if (chapterIds.length) {
        const commentsResult = await supabase.from('comments').select('id').in('chapter_id', chapterIds);
        if (alive && !commentsResult.error) setCommentCount((commentsResult.data || []).length);
      }
    })();

    return () => { alive = false; };
  }, [user]);

  const allBooks = books || [];
  const totalReads = allBooks.reduce((sum, book) => sum + Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0)), 0);
  const publishedCount = allBooks.filter((book) => publicationStatus(book) === 'Published').length;
  const totalBookLikes = allBooks.reduce((sum, book) => sum + (Number(book.like_count) || 0), 0);
  const totalChapterLikes = allBooks.filter((book) => book.status === 'published').reduce((sum, book) => sum + (book.chapters || []).filter((chapter) => chapter.status === 'published').reduce((chapterSum, chapter) => chapterSum + (Number(chapter.like_count) || 0), 0), 0);
  const totalSaves = Object.values(saves).reduce((sum, count) => sum + (Number(count) || 0), 0);

  const nextMilestone = publishedWords === null ? null : MILESTONES.find((milestone) => milestone > publishedWords) || null;
  const journeyProgress = publishedWords === null ? 0 : nextMilestone
    ? Math.min(100, Math.max(0, (publishedWords / nextMilestone) * 100))
    : 100;
  const firstName = (profile?.name || '').trim().split(/\s+/)[0] || 'Author';

  const rankedBooks = useMemo(() => [...allBooks].sort((a, b) =>
    (Number(b.reads || 0) + Number(b.read_adjustment || 0)) -
    (Number(a.reads || 0) + Number(a.read_adjustment || 0))
  ), [allBooks]);
  const topBooks = rankedBooks.slice(0, 5);
  const maxReads = Math.max(1, ...topBooks.map((book) => Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0))));

  const filteredBooks = allBooks.filter((book) => {
    if (filter === 'All') return true;
    if (filter === 'Published' || filter === 'Draft') return publicationStatus(book) === filter;
    return bookStoryStatus(book) === filter;
  });

  function switchTab(tab) {
    setActiveTab(tab);
  }

  return (
    <main className="ad">
      <section className="hero">
        <span className="eyebrow">Palixia author studio</span>
        <h1>Welcome back, {firstName}</h1>
        <span className="sub">Your stories, your readers, your journey.</span>
        <Link className="btn primary" href="/dashboard/books/new"><Icon name="plus" />Create a book</Link>
      </section>

      <nav className="tabs" role="tablist" aria-label="Author studio sections">
        {[['ov', 'Overview'], ['an', 'Analytics'], ['bk', 'Books'], ['pr', 'Promote']].map(([id, label]) => (
          <button key={id} className={'tab' + (activeTab === id ? ' on' : '')} type="button" role="tab" aria-selected={activeTab === id} onClick={() => switchTab(id)}>{label}</button>
        ))}
      </nav>

      <section className={'panel' + (activeTab === 'ov' ? ' on' : '')} id="ov" role="tabpanel">
        <div className="stats">
          <div className="stat"><span>Total reads</span><b>{books === null ? '—' : fmtNum(totalReads)}</b><small>Across all your books</small></div>
          <div className="stat"><span>Your books</span><b>{books === null ? '—' : fmtNum(allBooks.length)}</b><small>{fmtNum(publishedCount)} published</small></div>
          <div className="stat"><span>Followers</span><b>{stats ? fmtNum(stats.followers || 0) : '—'}</b><small>Readers following you</small></div>
          <div className="stat"><span>Published words</span><b>{publishedWords === null ? '—' : fmtNum(publishedWords)}</b><small>Your writing so far</small></div>
        </div>

        <div className="card wj-card">
          <div className="stack"><span className="eyebrow">Every word counts</span><h2>Your Word Journey</h2></div>
          <div className="journey-row"><span className="journey-big">{publishedWords === null ? '—' : fmtNum(publishedWords)}</span><span className="journey-next">{nextMilestone ? 'Next milestone ' + fmtNum(nextMilestone) : publishedWords === null ? 'Milestone loading' : '1M+ milestone reached'}</span></div>
          <div className="bar" role="progressbar" aria-label="Published words toward next milestone" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(journeyProgress)}><i style={{ width: journeyProgress + '%' }} /></div>
          <span className="sub small-sub">{publishedWords === null ? 'Your published word count is loading.' : nextMilestone ? fmtNum(Math.max(0, nextMilestone - publishedWords)) + ' words to go. Only published chapters count toward your milestone.' : 'You have passed the listed milestones. Keep writing.'}</span>
          <WordJourneyMilestones user={user} />
        </div>

        <div className="card earn">
          <div className="earn-head">
            <span className="earn-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M13 3L5 14h6l-1 7 8-11h-6l1-7z" /></svg></span>
            <div className="stack"><span className="eyebrow gold">Reader support</span><h2>Your stories can earn.</h2></div>
          </div>
          <span className="sub">Readers can support you with Sparks. Your Sparks are available in your author wallet.</span>
          <Link className="btn gold" href="/dashboard/earnings">View author wallet</Link>
        </div>

        <div className="stack engagement-section">
          <div className="stack"><span className="eyebrow">Reader response</span><h2>Engagement</h2><span className="sub">How readers are responding to your published work.</span></div>
          <div className="eng-grid">
            <div className="eng"><Icon name="heart" /><b>{fmtNum(totalBookLikes)}</b><span>Book likes</span></div>
            <div className="eng"><Icon name="heart" /><b>{fmtNum(totalChapterLikes)}</b><span>Chapter likes</span></div>
            <div className="eng"><Icon name="mark" /><b>{fmtNum(totalSaves)}</b><span>Bookmarks</span></div>
            <div className="eng"><Icon name="comment" /><b>{fmtNum(commentCount)}</b><span>Comments</span></div>
          </div>
        </div>
      </section>

      <section className={'panel' + (activeTab === 'an' ? ' on' : '')} id="an" role="tabpanel" hidden={activeTab !== 'an'}>
        <div className="stack"><span className="eyebrow">What readers are opening</span><h2>Reader analytics</h2><span className="sub">Your most-read stories and the response they are getting.</span></div>
        {books === null && <p className="sub">Loading your latest book activity…</p>}
        {failed && <p className="sub">We could not load your books. Check your connection and refresh.</p>}
        {books && topBooks.length > 0 && <div className="list">{topBooks.map((book, index) => {
          const reads = Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0));
          return <article className="row-card" key={book.id}>
            <div className="row-head">
              <div className="cover-wrap compact-cover"><Cover b={{ ...book, author_name: '' }} showTags={false} /></div>
              <span className="row-title">{formatBookTitle(book.title)}</span>
              <Link className="pill-btn" href={'/dashboard/books/' + book.id}>Manage</Link>
            </div>
            <div className="bar thin"><i style={{ width: Math.round(reads / maxReads * 100) + '%' }} /></div>
            <div className="meta"><span><Icon name="eye" /><b>{fmtNum(reads)}</b> reads</span><span><Icon name="heart" /><b>{fmtNum(book.like_count || 0)}</b> likes</span></div>
          </article>;
        })}</div>}
        {books && topBooks.length === 0 && !failed && <p className="sub">Your published story activity will appear here.</p>}
        <span className="sub fine-print">Based on the latest recorded activity across your books.</span>
      </section>

      <section className={'panel' + (activeTab === 'bk' ? ' on' : '')} id="bk" role="tabpanel" hidden={activeTab !== 'bk'}>
        <div className="lib-head">
          <div className="stack"><span className="eyebrow">Your library as a creator</span><h2>Books</h2></div>
          <Link className="btn primary small" href="/dashboard/books/new"><Icon name="plus" />Create</Link>
        </div>
        <span className="sub">Manage publishing, chapters and the performance of every story.</span>
        <div className="chips" aria-label="Filter books by status">
          {FILTERS.map((value) => <button key={value} type="button" className={'chip' + (filter === value ? ' on' : '')} aria-pressed={filter === value} onClick={() => setFilter(value)}>{value}</button>)}
        </div>
        {books === null && <p className="sub">Loading your books…</p>}
        {failed && <p className="sub">We could not load your books. Check your connection and refresh.</p>}
        {books && books.length === 0 && !failed && <Empty title="Your next story starts here." text="Create a title, add a cover and description, then publish your first chapter." href="/dashboard/books/new" cta="Create your first book" />}
        {books && books.length > 0 && filteredBooks.length > 0 && <div className="list">{filteredBooks.map((book) => {
          const chapters = book.chapters || [];
          const publishedChapters = chapters.filter((chapter) => chapter.status === 'published').length;
          const storyStatus = bookStoryStatus(book);
          const pubStatus = publicationStatus(book);
          return <article className="book" key={book.id}>
            <div className="book-top">
              <div className="cover-wrap"><Cover b={{ ...book, author_name: '' }} showTags={false} /></div>
              <div className="book-info">
                <span className="book-title">{formatBookTitle(book.title)}</span>
                <div className="tags"><span className={'tag ' + pubStatus}>{pubStatus}</span><span className={'tag ' + storyStatus}>{storyStatus}</span><span className="tag Book">{typeLabel(book.book_type)}</span></div>
                <div className="meta"><span><Icon name="page" />{fmtNum(chapters.length)} ch.</span><span><Icon name="heart" />{fmtNum(book.like_count || 0)}</span><span><Icon name="mark" />{fmtNum(saves[book.id] || 0)}</span></div>
              </div>
            </div>
            <Link className="manage" href={'/dashboard/books/' + book.id}>Manage book <span aria-hidden="true">›</span></Link>
          </article>;
        })}</div>}
        {books && books.length > 0 && filteredBooks.length === 0 && <p className="sub">No books match this status yet.</p>}
      </section>

      <section className={'panel' + (activeTab === 'pr' ? ' on' : '')} id="pr" role="tabpanel" hidden={activeTab !== 'pr'}>
        <div className="stack"><span className="eyebrow">Help your story travel</span><h2>Promotional toolkit</h2><span className="sub">Ready-made share cards, captions and graphics for sharing your published books.</span></div>
        <div className="tip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></svg>Pick a published book below to open its toolkit.</div>
        {books === null && <p className="sub">Loading your books…</p>}
        {books && allBooks.filter((book) => publicationStatus(book) === 'Published').length > 0
          ? <div className="list">{allBooks.filter((book) => publicationStatus(book) === 'Published').map((book) => <PromoKit key={book.id} book={book} authorName={profile?.name} />)}</div>
          : books && <p className="sub">Your published books will appear here once you publish a story.</p>}
      </section>
    </main>
  );
}

export default function DashboardPage() {
  return <Guard roles={['author', 'admin']}><Dashboard /></Guard>;
}
