'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { fmtNum, typeLabel, formatBookTitle } from '@/lib/format';
import Guard from '@/components/Guard';
import Cover from '@/components/Cover';
import Empty from '@/components/Empty';
import PromoKit from '@/components/PromoKit';

function Dashboard() {
  const { user, profile } = useAuth();
  const [books, setBooks] = useState(null);
  const [stats, setStats] = useState(null);
  const [publishedWords, setPublishedWords] = useState(null);
  const [saves, setSaves] = useState({});
  const [commentCount, setCommentCount] = useState(0);
  const [failed, setFailed] = useState(false);
  const [bookLayout, setBookLayout] = useState('cards');
  const [bookFilter, setBookFilter] = useState('all');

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
  const drafts = all.filter((book) => book.status === 'draft').length;
  const totalBookLikes = all.reduce((sum, book) => sum + (Number(book.like_count) || 0), 0);
  const totalChapterLikes = all.reduce((sum, book) => sum + (book.chapters || []).reduce((n, chapter) => n + (Number(chapter.like_count) || 0), 0), 0);
  const totalSaves = Object.values(saves).reduce((sum, count) => sum + (Number(count) || 0), 0);
  const milestones = [5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
  const nextMilestone = publishedWords === null ? null : milestones.find((n) => n > publishedWords) || null;
  const previousMilestone = publishedWords === null ? 0 : [...milestones].reverse().find((n) => n <= publishedWords) || 0;
  const wordProgress = publishedWords === null ? 0 : nextMilestone
    ? Math.min(100, Math.max(0, ((publishedWords - previousMilestone) / (nextMilestone - previousMilestone)) * 100))
    : 100;
  const first = (profile?.name || '').split(' ')[0] || profile?.name || 'Author';
  const rankedBooks = [...all].sort((a, b) => (Number(b.reads || 0) + Number(b.read_adjustment || 0)) - (Number(a.reads || 0) + Number(a.read_adjustment || 0)));
  const topBooks = rankedBooks.slice(0, 3);
  const visibleBooks = useMemo(() => all.filter((book) => bookFilter === 'all' || (bookFilter === 'published' ? book.status === 'published' : book.status === 'draft')), [all, bookFilter]);

  return (
    <div className="author-studio compact-author-studio">
      <header className="compact-author-greeting">
        <div className="compact-author-avatar">{first.charAt(0).toUpperCase()}</div>
        <div><p className="compact-muted compact-sm">Author studio</p><h1>Welcome back, {first}</h1></div>
      </header>

      <section className="compact-card compact-reads-hero">
        <div className="compact-between compact-top">
          <div><p className="compact-muted compact-sm">Total reads</p><p className="compact-big">{books === null ? '—' : fmtNum(totalReads)}</p></div>
          <span className="compact-hero-note">Across all your books</span>
        </div>
      </section>

      <div className="compact-grid-two compact-actions">
        <Link className="compact-button compact-primary" href="/dashboard/books/new">＋ Create a book</Link>
        <Link className="compact-button compact-outline" href={'/author/' + (profile?.username || '')}>Public page ↗</Link>
      </div>

      <section className="compact-card compact-stat-list">
        <div className="compact-stat-row"><span className="compact-icon">▤</span><div className="compact-grow"><p>Your books</p><p className="compact-muted compact-sm">{published} published · {drafts} drafts</p></div><strong>{books === null ? '—' : fmtNum(all.length)}</strong></div>
        <div className="compact-stat-row"><span className="compact-icon">♡</span><div className="compact-grow"><p>Followers</p><p className="compact-muted compact-sm">Readers following you</p></div><strong>{stats ? fmtNum(stats.followers || 0) : '—'}</strong></div>
        <div className="compact-stat-row"><span className="compact-icon">Aa</span><div className="compact-grow"><p>Published words</p><p className="compact-muted compact-sm">Your writing so far</p></div><strong>{publishedWords === null ? '—' : fmtNum(publishedWords)}</strong></div>
      </section>

      <section className="compact-card">
        <div className="compact-between compact-base"><h2>Your word journey</h2><span className="compact-muted compact-sm">Next: {publishedWords === null ? '—' : nextMilestone ? fmtNum(nextMilestone) : '1M+'}</span></div>
        <p className="compact-word-total">{publishedWords === null ? '—' : fmtNum(publishedWords)} <span className="compact-muted compact-sm">published words</span></p>
        <div className="compact-progress" role="progressbar" aria-label="Progress to next word milestone" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(wordProgress)}><i style={{ width: wordProgress + '%' }} /></div>
        <p className="compact-muted compact-sm compact-mt">{publishedWords === null ? 'Word Journey data is not available yet.' : nextMilestone ? fmtNum(Math.max(0, nextMilestone - publishedWords)) + ' words to your next milestone' : 'You have passed every current milestone.'}</p>
      </section>

      <section className="compact-card compact-sparks">
        <span className="compact-icon compact-icon-large">✨</span>
        <div className="compact-grow"><h2>Your stories can earn</h2><p className="compact-muted compact-sm">You receive 90% of eligible reader Sparks.</p></div>
        <Link className="compact-button compact-primary compact-small-button" href="/dashboard/earnings">Wallet</Link>
      </section>

      <h2 className="compact-section-title">Engagement</h2>
      <div className="compact-grid-two compact-engagement">
        <div><span className="compact-muted compact-sm">Book likes</span><strong>{fmtNum(totalBookLikes)}</strong></div>
        <div><span className="compact-muted compact-sm">Chapter likes</span><strong>{fmtNum(totalChapterLikes)}</strong></div>
        <div><span className="compact-muted compact-sm">Bookmarks</span><strong>{fmtNum(totalSaves)}</strong></div>
        <div><span className="compact-muted compact-sm">Comments</span><strong>{fmtNum(commentCount)}</strong></div>
      </div>

      {failed && <p className="notice">We could not load your books. Check your connection and refresh.</p>}
      {books === null && <p className="muted">Loading your author studio…</p>}
      {books && books.length === 0 && !failed && <Empty title="Your next story starts here." text="Create a title, add a cover and description, then publish your first chapter." href="/dashboard/books/new" cta="Create your first book" />}

      {books && books.length > 0 && <>
        <div className="compact-between compact-base compact-section-heading"><h2>Your top books</h2><Link className="link compact-sm" href="#author-books">See all</Link></div>
        <section className="compact-card compact-stat-list compact-top-books">
          {topBooks.map((book) => {
            const reads = Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0));
            return <Link className="compact-stat-row" href={'/dashboard/books/' + book.id} key={book.id}>
              <div className="compact-mini-cover"><Cover b={{ ...book, author_name: '' }} /></div>
              <div className="compact-grow"><p className="compact-book-title">{formatBookTitle(book.title)}</p><div className="compact-progress compact-thin"><i style={{ width: (reads / Math.max(1, ...topBooks.map((b) => Math.max(0, Number(b.reads || 0) + Number(b.read_adjustment || 0)))) * 100) + '%' }} /></div></div>
              <div className="compact-number"><strong>{fmtNum(reads)}</strong><span className="compact-muted compact-xs">{fmtNum(book.like_count || 0)} likes</span></div>
            </Link>;
          })}
        </section>

        <div className="compact-between compact-base compact-section-heading" id="author-books"><h2>Your books</h2>
          <div className="compact-view-toggle"><button type="button" className={bookLayout === 'cards' ? 'active' : ''} aria-pressed={bookLayout === 'cards'} onClick={() => setBookLayout('cards')}>Cards</button><button type="button" className={bookLayout === 'table' ? 'active' : ''} aria-pressed={bookLayout === 'table'} onClick={() => setBookLayout('table')}>Table</button></div>
        </div>
        <div className="compact-chips" role="group" aria-label="Filter books">
          <button type="button" className={bookFilter === 'all' ? 'active' : ''} aria-pressed={bookFilter === 'all'} onClick={() => setBookFilter('all')}>All {all.length}</button>
          <button type="button" className={bookFilter === 'published' ? 'active' : ''} aria-pressed={bookFilter === 'published'} onClick={() => setBookFilter('published')}>Published {published}</button>
          <button type="button" className={bookFilter === 'draft' ? 'active' : ''} aria-pressed={bookFilter === 'draft'} onClick={() => setBookFilter('draft')}>Drafts {drafts}</button>
        </div>
        {bookLayout === 'cards' ? <div className="compact-book-list">
          {visibleBooks.map((book) => {
            const chapters = book.chapters || [];
            const live = chapters.filter((chapter) => chapter.status === 'published').length;
            const reads = Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0));
            return <Link className="compact-card compact-book-card" href={'/dashboard/books/' + book.id} key={book.id}>
              <div className="compact-book-cover"><Cover b={{ ...book, author_name: '' }} /></div>
              <div className="compact-grow"><div className="compact-tags"><span className={'compact-tag ' + (book.status === 'published' ? 'published' : 'draft')}>{book.status === 'published' ? 'Published' : book.status === 'draft' ? 'Draft' : 'Unpublished'}</span><span className="compact-tag">{book.story_status === 'completed' ? 'Completed' : book.story_status === 'hiatus' ? 'Hiatus' : 'Ongoing'}</span></div>
                <p className="compact-book-title">{formatBookTitle(book.title)}</p><p className="compact-muted compact-sm compact-book-meta">{typeLabel(book.book_type)}</p>
                <p className="compact-muted compact-sm compact-book-stats">{live}/{chapters.length} ch <span>Reads {fmtNum(reads)}</span><span>♥ {fmtNum(book.like_count || 0)}</span><span>🔖 {fmtNum(saves[book.id] || 0)}</span></p>
              </div><span className="compact-chevron">›</span>
            </Link>;
          })}
          {visibleBooks.length === 0 && <p className="compact-muted compact-empty">No books in this filter yet.</p>}
        </div> : <div className="tablewrap compact-table-wrap"><table><thead><tr><th>Book</th><th>Status</th><th>Chapters</th><th>Reads</th><th>Likes</th><th /></tr></thead><tbody>
          {visibleBooks.map((book) => <tr key={book.id}><td><Link href={'/dashboard/books/' + book.id}>{formatBookTitle(book.title)}</Link></td><td>{book.status === 'published' ? 'Published' : 'Draft'}</td><td>{(book.chapters || []).filter((c) => c.status === 'published').length}/{(book.chapters || []).length}</td><td>{fmtNum(Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0)))}</td><td>{fmtNum(book.like_count || 0)}</td><td><Link className="link" href={'/dashboard/books/' + book.id}>Manage</Link></td></tr>)}
        </tbody></table></div>}
        <Link className="compact-card compact-add-book" href="/dashboard/books/new">＋ Create a book</Link>

        <div className="compact-between compact-base compact-section-heading"><h2>Promote your books</h2><span className="compact-muted compact-sm">{published} published</span></div>
        <section className="compact-card compact-promo-list">
          {all.filter((book) => book.status === 'published').map((book) => <PromoKit key={book.id} book={book} authorName={profile?.name || first} />)}
          {published === 0 && <p className="compact-muted compact-sm">Published books will appear here when they are ready to share.</p>}
        </section>
      </>}
    </div>
  );
}

export default function DashboardPage() {
  return <Guard roles={['author', 'admin']}><Dashboard /></Guard>;
}
