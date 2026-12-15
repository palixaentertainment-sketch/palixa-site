'use client';
import { useEffect, useState } from 'react';
import './dashboard.css';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { fmtNum, typeLabel, formatBookTitle } from '@/lib/format';
import Guard from '@/components/Guard';
import Cover from '@/components/Cover';
import Empty from '@/components/Empty';
import PromoKit from '@/components/PromoKit';
import Logo from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';

function Dashboard() {
  const { user, profile } = useAuth();
  const [books, setBooks] = useState(null);
  const [stats, setStats] = useState(null);
  const [publishedWords, setPublishedWords] = useState(null);
  const [saves, setSaves] = useState({});
  const [commentCount, setCommentCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [bookLayout, setBookLayout] = useState('cards');

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [b, s, sv, wordCount] = await Promise.all([
        supabase.from('books').select('id,title,cover_url,book_type,status,story_status,reads,read_adjustment,is_sample,like_count,chapters(id,status,like_count)').eq('author_id', user.id).order('updated_at', { ascending: false }),
        supabase.rpc('author_stats', { p_author: user.id }),
        supabase.rpc('book_saves'),
        supabase.rpc('author_published_word_count'),
      ]);
      if (b.error) { setFailed(true); setBooks([]); return; }
      const loadedBooks = b.data || [];
      setBooks(loadedBooks);
      setStats(s.data || null);
      if (!wordCount.error) setPublishedWords(Number(wordCount.data || 0));
      const m = {};
      (sv.data || []).forEach((r) => { m[r.book_id] = Number(r.saves); });
      setSaves(m);
      const chapterIds = loadedBooks.flatMap((book) => (book.chapters || []).map((chapter) => chapter.id));
      if (chapterIds.length) {
        const c = await supabase.from('comments').select('chapter_id').in('chapter_id', chapterIds);
        if (!c.error) setCommentCount((c.data || []).length);
      }
    })();
  }, [user]);

  const all = books || [];
  const totalReads = all.reduce((sum, book) => sum + Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0)), 0);
  const published = all.filter((book) => book.status === 'published').length;
  const totalBookLikes = all.reduce((sum, book) => sum + (Number(book.like_count) || 0), 0);
  const totalChapterLikes = all.reduce((sum, book) => sum + (book.chapters || []).reduce((chapterSum, chapter) => chapterSum + (Number(chapter.like_count) || 0), 0), 0);
  const totalSaves = Object.values(saves).reduce((sum, count) => sum + (Number(count) || 0), 0);
  const wordMilestones = [5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
  const nextWordMilestone = publishedWords === null ? null : wordMilestones.find((milestone) => milestone > publishedWords) || null;
  const previousWordMilestone = publishedWords === null ? 0 : [...wordMilestones].reverse().find((milestone) => milestone <= publishedWords) || 0;
  const wordProgress = publishedWords === null ? 0 : nextWordMilestone
    ? Math.min(100, Math.max(0, ((publishedWords - previousWordMilestone) / (nextWordMilestone - previousWordMilestone)) * 100))
    : 100;
  const first = (profile.name || '').split(' ')[0] || profile.name || 'Author';
  const rankedBooks = [...all].sort((a, b) => (Number(b.reads || 0) + Number(b.read_adjustment || 0)) - (Number(a.reads || 0) + Number(a.read_adjustment || 0)));
  const topBooks = rankedBooks.slice(0, 5);
  const maxBookReads = Math.max(1, ...topBooks.map((book) => Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0))));
  const maxBookLikes = Math.max(1, ...topBooks.map((book) => Number(book.like_count) || 0));

  return (
    <div className="author-studio">
      <div className="author-dashboard-brand"><Logo size="header" /><ThemeToggle /></div>
      <header className="author-studio-hero">
        <div className="author-studio-hero-glow" aria-hidden="true" />
        <div className="author-studio-kicker">PALIXIA AUTHOR STUDIO</div>
        <div className="author-studio-hero-main">
          <div>
            <h1>Welcome back, {first}.</h1>
            <p>Your stories, your readers, your journey.</p>
          </div>
          <div className="author-studio-hero-actions">
            <Link className="btn author-primary-action" href="/dashboard/books/new">＋ Create a book</Link>
            <Link className="btn author-secondary-action" href={'/author/' + profile.username}>View public page <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
        <nav className="author-studio-jumpnav" aria-label="Author dashboard sections">
          <a href="#author-overview">Overview</a>
          <a href="#author-analytics">Analytics</a>
          <a href="#author-books">Your books</a>
          <a href="#author-promotion">Promote</a>
        </nav>
      </header>

      <section className="author-overview-grid" id="author-overview" aria-label="Author overview">
        <div className="author-metric-card author-metric-featured">
          <span className="author-metric-icon" aria-hidden="true">↗</span>
          <span className="author-metric-label">Total reads</span>
          <strong>{books === null ? '—' : fmtNum(totalReads)}</strong>
          <small>Across all your books</small>
        </div>
        <div className="author-metric-card">
          <span className="author-metric-icon" aria-hidden="true">▤</span>
          <span className="author-metric-label">Your books</span>
          <strong>{books === null ? '—' : fmtNum(all.length)}</strong>
          <small>{published} published</small>
        </div>
        <div className="author-metric-card">
          <span className="author-metric-icon" aria-hidden="true">♡</span>
          <span className="author-metric-label">Followers</span>
          <strong>{stats ? fmtNum(stats.followers || 0) : '—'}</strong>
          <small>Readers following your work</small>
        </div>
        <div className="author-metric-card">
          <span className="author-metric-icon" aria-hidden="true">✎</span>
          <span className="author-metric-label">Published words</span>
          <strong>{publishedWords === null ? '—' : fmtNum(publishedWords)}</strong>
          <small>Your writing so far</small>
        </div>
      </section>

      <section className="author-panel author-word-panel">
        <div className="author-panel-heading">
          <div>
            <span className="author-eyebrow">KEEP THE PAGES TURNING</span>
            <h2>Your Word Journey</h2>
            <p>Every published word is a step forward.</p>
          </div>
          <span className="author-panel-emblem" aria-hidden="true">Aa</span>
        </div>
        <div className="author-word-progress-row">
          <div><strong>{publishedWords === null ? '—' : fmtNum(publishedWords)}</strong><span>published words</span></div>
          <div className="author-word-next"><span>Next milestone</span><strong>{publishedWords === null ? '—' : nextWordMilestone ? fmtNum(nextWordMilestone) : '1M+ reached'}</strong></div>
        </div>
        <div className="author-progress-track" role="progressbar" aria-label="Progress to next word milestone" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(wordProgress)}>
          <span style={{ width: wordProgress + '%' }} />
        </div>
        <p className="author-panel-footnote">{publishedWords === null ? 'Word Journey data is not available yet. Check the database migration in the release notes.' : nextWordMilestone ? fmtNum(Math.max(0, nextWordMilestone - publishedWords)) + ' more published words to your next milestone.' : 'You have passed every current Word Journey milestone. Congratulations!'}</p>
        <p className="author-panel-footnote">Only published chapters in published text books count. Drafts, unpublished books and comic pages are excluded.</p>
      </section>

      <div className="author-two-column">
        <section className="author-earnings-panel">
          <div className="author-panel-topline"><span className="author-eyebrow">SPARKS · LIVE</span><span className="author-live-dot">● Live</span></div>
          <h2>Your stories can earn.</h2>
          <p>Readers can support your work with Sparks. Your share is recorded in your author wallet.</p>
          <Link className="btn author-earnings-button" href="/dashboard/earnings">View author wallet <span aria-hidden="true">→</span></Link>
          <small>You receive 90% of eligible reader support; Palixia retains 10%. Withdrawals are not open yet.</small>
        </section>
        <section className="author-panel author-engagement-panel">
          <div className="author-panel-heading compact">
            <div><span className="author-eyebrow">READER RESPONSE</span><h2>Engagement</h2></div>
          </div>
          <div className="author-engagement-grid">
            <div><strong>{fmtNum(totalBookLikes)}</strong><span>Book likes</span></div>
            <div><strong>{fmtNum(totalChapterLikes)}</strong><span>Chapter likes</span></div>
            <div><strong>{fmtNum(totalSaves)}</strong><span>Bookmarks</span></div>
            <div><strong>{fmtNum(commentCount)}</strong><span>Comments</span></div>
          </div>
          <p className="author-panel-footnote">A quick look at how readers are responding to your published work.</p>
        </section>
      </div>

      {failed && <p className="notice">We could not load your books. Check your connection and refresh.</p>}
      {books === null && <p className="muted">Loading your author studio…</p>}
      {books && books.length === 0 && !failed && (
        <Empty title="Your next story starts here." text="Create a title, add a cover and description, then publish your first chapter." href="/dashboard/books/new" cta="Create your first book" />
      )}

      {books && books.length > 0 && (
        <section className="author-panel author-analytics-panel" id="author-analytics">
          <div className="author-section-heading">
            <div><span className="author-eyebrow">WHAT READERS ARE OPENING</span><h2>Reader analytics</h2><p>Your most-read stories and the response they are receiving.</p></div>
          </div>
          {topBooks.length ? (
            <div className="author-book-analytics">
              {topBooks.map((book, index) => {
                const reads = Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0));
                const likes = Number(book.like_count) || 0;
                return (
                  <div className="author-analytics-row" key={book.id}>
                    <span className="author-analytics-rank">{index + 1}</span>
                    <div className="author-analytics-cover"><Cover b={{ ...book, author_name: '' }} /></div>
                    <div className="author-analytics-main">
                      <strong>{formatBookTitle(book.title)}</strong>
                      <div className="author-bar-line"><span>Reads</span><div className="author-mini-track"><i style={{ width: (reads / maxBookReads * 100) + '%' }} /></div><b>{fmtNum(reads)}</b></div>
                      <div className="author-bar-line likes"><span>Likes</span><div className="author-mini-track"><i style={{ width: (likes / maxBookLikes * 100) + '%' }} /></div><b>{fmtNum(likes)}</b></div>
                    </div>
                    <Link className="author-analytics-manage" href={'/dashboard/books/' + book.id}>Manage</Link>
                  </div>
                );
              })}
            </div>
          ) : <p className="muted">Your book activity will appear here.</p>}
          <p className="author-panel-footnote">Based on the read and like totals currently recorded for each book. This is not a daily or historical activity chart.</p>
        </section>
      )}

      {books && books.length > 0 && (
        <section className="author-panel author-promotion-panel" id="author-promotion">
          <div className="author-section-heading">
            <div><span className="author-eyebrow">HELP YOUR STORIES TRAVEL</span><h2>Promotional toolkit</h2><p>Ready-made links, captions and graphics for sharing your published books.</p></div>
            <span className="author-section-count">{books.filter((book) => book.status === 'published').length} published</span>
          </div>
          <div className="author-promo-list">
            {books.filter((book) => book.status === 'published').map((book) => (
              <PromoKit key={book.id} book={book} authorName={profile.name} />
            ))}
          </div>
        </section>
      )}

      {books && books.length > 0 && (
        <section className="author-books-section" id="author-books">
          <div className="author-section-heading">
            <div><span className="author-eyebrow">YOUR LIBRARY AS A CREATOR</span><h2>Your books</h2><p>Manage publishing, chapters and the performance of every story.</p></div>
            <div className="author-view-toggle" role="group" aria-label="Book display">
              <button type="button" className={bookLayout === 'cards' ? 'active' : ''} aria-pressed={bookLayout === 'cards'} onClick={() => setBookLayout('cards')}>▦ Cards</button>
              <button type="button" className={bookLayout === 'table' ? 'active' : ''} aria-pressed={bookLayout === 'table'} onClick={() => setBookLayout('table')}>☷ Table</button>
            </div>
          </div>
          {bookLayout === 'cards' ? (
            <div className="author-books-grid">
              {books.map((book) => {
                const live = (book.chapters || []).filter((chapter) => chapter.status === 'published').length;
                const reads = Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0));
                return (
                  <article className="author-book-card" key={book.id}>
                    <div className="author-book-card-cover"><Cover b={{ ...book, author_name: '' }} /></div>
                    <div className="author-book-card-content">
                      <div className="author-book-statuses">
                        <span className={'badge ' + (book.status === 'published' ? 'live' : 'draft')}>{book.status === 'published' ? 'Published' : book.status === 'draft' ? 'Draft' : 'Unpublished'}</span>
                        <span className="badge">{book.story_status === 'completed' ? 'Completed' : book.story_status === 'hiatus' ? 'On hiatus' : 'Ongoing'}</span>
                      </div>
                      <h3>{formatBookTitle(book.title)}</h3>
                      <span className="author-book-format">{typeLabel(book.book_type)}</span>
                      <div className="author-book-card-stats">
                        <span><b>{live}/{(book.chapters || []).length}</b> Chapters</span>
                        <span><b>{fmtNum(reads)}</b> Reads</span>
                        <span><b>{fmtNum(book.like_count || 0)}</b> Likes</span>
                        <span><b>{fmtNum(saves[book.id] || 0)}</b> Saves</span>
                      </div>
                      <Link className="btn author-book-manage" href={'/dashboard/books/' + book.id}>Manage book <span aria-hidden="true">→</span></Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="tablewrap author-books-table-wrap">
              <table>
                <thead><tr><th>Book</th><th>Format</th><th>Publishing</th><th>Story</th><th className="num">Chapters</th><th className="num">Reads</th><th className="num">Likes</th><th className="num">Saves</th><th /></tr></thead>
                <tbody>
                  {books.map((book) => {
                    const live = (book.chapters || []).filter((chapter) => chapter.status === 'published').length;
                    return (
                      <tr key={book.id}>
                        <td><div className="tcell"><div style={{ width: '2.4rem' }}><Cover b={{ ...book, author_name: '' }} /></div><b style={{ overflowWrap: 'anywhere' }}>{formatBookTitle(book.title)}</b></div></td>
                        <td>{typeLabel(book.book_type)}</td>
                        <td><span className={'badge ' + (book.status === 'published' ? 'live' : 'draft')}>{book.status === 'published' ? 'Published' : book.status === 'draft' ? 'Draft' : 'Unpublished'}</span></td>
                        <td><span className="badge">{book.story_status === 'completed' ? 'Completed' : book.story_status === 'hiatus' ? 'On hiatus' : 'Ongoing'}</span></td>
                        <td className="num">{live} / {(book.chapters || []).length}</td>
                        <td className="num">{fmtNum(Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0)))}</td>
                        <td className="num">{fmtNum(book.like_count || 0)}</td>
                        <td className="num">{fmtNum(saves[book.id] || 0)}</td>
                        <td><Link className="btn ghost small" href={'/dashboard/books/' + book.id}>Manage</Link></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="author-panel-footnote">Chapters shows published / total. Reads count the first time a signed-in reader opens any chapter of your book.</p>
        </section>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return <Guard roles={['author', 'admin']}><Dashboard /></Guard>;
}
