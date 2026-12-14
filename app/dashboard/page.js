'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { fmtNum, formatBookTitle } from '@/lib/format';
import Guard from '@/components/Guard';
import Cover from '@/components/Cover';
import Empty from '@/components/Empty';
import PromoKit from '@/components/PromoKit';

function Dashboard() {
  const { user, profile } = useAuth();
  const [books, setBooks] = useState(null);
  const [stats, setStats] = useState(null);
  const [saves, setSaves] = useState({});
  const [commentCount, setCommentCount] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [b, s, sv] = await Promise.all([
        supabase.from('books').select('id,title,cover_url,book_type,status,story_status,reads,read_adjustment,is_sample,like_count,chapters(id,status,like_count)').eq('author_id', user.id).order('updated_at', { ascending: false }),
        supabase.rpc('author_stats', { p_author: user.id }),
        supabase.rpc('book_saves'),
      ]);
      if (b.error) { setFailed(true); setBooks([]); return; }
      const loadedBooks = b.data || [];
      setBooks(loadedBooks);
      setStats(s.data || null);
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
  const firstBook = all[0] || null;
  const firstBookLive = firstBook ? (firstBook.chapters || []).filter((chapter) => chapter.status === 'published').length : 0;
  const totalLikes = all.reduce((sum, book) => sum + (Number(book.like_count) || 0), 0);
  const totalSaves = Object.values(saves).reduce((sum, count) => sum + (Number(count) || 0), 0);
  const first = (profile?.name || '').split(' ')[0] || profile?.name || 'Author';
  const rankedBooks = [...all].sort((a, b) => (Number(b.reads || 0) + Number(b.read_adjustment || 0)) - (Number(a.reads || 0) + Number(a.read_adjustment || 0))).slice(0, 5);
  const maxReads = Math.max(1, ...rankedBooks.map((book) => Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0))));

  return (
    <>
      <header className="topbar author-dashboard-topbar">
        <div className="bar">
          <Link className="exit" href="https://palixia.com">‹ Palixia</Link>
          <span className="eyebrow">Author studio</span>
        </div>
        <nav className="seg" aria-label="Author studio navigation">
          <Link href="/dashboard" aria-current="page">Home</Link>
          <a href="#books">Books</a>
          <a href="#stats">Stats</a>
          <a href="#promote">Promote</a>
        </nav>
      </header>

      <main className="page author-dashboard-page">
        <section className="tab author-dashboard">
          <div className="head">
            <div><div className="eyebrow">Welcome back</div><h1 className="title">{first}</h1></div>
            <div className="avatar">{first.charAt(0).toUpperCase()}</div>
          </div>

          {firstBook ? (
            <div className="card continue">
              <div className="top">
                <div className="cover author-dashboard-cover"><Cover b={{ ...firstBook, author_name: '' }} /></div>
                <div className="author-dashboard-book-heading">
                  <div className="label">Continue writing</div>
                  <div className="h2">{formatBookTitle(firstBook.title)}</div>
                  <div className="eyebrow">{firstBookLive} published chapters · {firstBook.story_status === 'completed' ? 'Completed' : firstBook.story_status === 'hiatus' ? 'On hiatus' : 'Ongoing'}</div>
                </div>
              </div>
              <Link className="btn" href={'/dashboard/books/' + firstBook.id + '/chapters/new'}>Write next chapter</Link>
            </div>
          ) : (
            <div className="card continue">
              <div><div className="label">Your writing space</div><div className="h2">Your next story starts here.</div><p className="eyebrow">Create a book and start sharing your work with readers.</p></div>
              <Link className="btn" href="/dashboard/books/new">Create your first book</Link>
            </div>
          )}

          <div className="list" id="books">
            {books === null && <p className="empty">Loading your books…</p>}
            {books && books.length === 0 && !failed && <Empty title="No books yet." text="Create a title, add a cover and description, then publish your first chapter." href="/dashboard/books/new" cta="Create your first book" />}
            {books && books.map((book) => {
              const live = (book.chapters || []).filter((chapter) => chapter.status === 'published').length;
              const reads = Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0));
              return (
                <Link className="row" href={'/dashboard/books/' + book.id} key={book.id}>
                  <span className="cover author-dashboard-row-cover"><Cover b={{ ...book, author_name: '' }} /></span>
                  <span className="info">
                    <span className="name">{formatBookTitle(book.title)}</span>
                    <span className="meta"><i className={'dot ' + (book.status === 'published' ? 'is-live' : 'is-draft')} />{book.story_status === 'completed' ? 'Completed' : book.story_status === 'hiatus' ? 'Hiatus' : 'Ongoing'} · {live} chapters</span>
                  </span>
                  <span className="reads"><b className="num">{fmtNum(reads)}</b><span>reads</span></span>
                </Link>
              );
            })}
          </div>

          {failed && <p className="empty" role="alert">We could not load your books. Check your connection and refresh.</p>}

          <section className="author-dashboard-extra" id="stats">
            <div className="sec-head"><h2 className="h2">Your numbers</h2><span className="eyebrow">LIVE OVERVIEW</span></div>
            <div className="author-dashboard-stats">
              <div><b>{books === null ? '—' : fmtNum(totalReads)}</b><span>Total reads</span></div>
              <div><b>{books === null ? '—' : fmtNum(all.length)}</b><span>Books</span></div>
              <div><b>{stats ? fmtNum(stats.followers || 0) : '—'}</b><span>Followers</span></div>
              <div><b>{fmtNum(totalLikes)}</b><span>Book likes</span></div>
              <div><b>{fmtNum(totalSaves)}</b><span>Bookmarks</span></div>
              <div><b>{fmtNum(commentCount)}</b><span>Comments</span></div>
            </div>
            <div className="author-dashboard-rankings">
              <h3 className="h2">Most-read books</h3>
              {rankedBooks.length ? rankedBooks.map((book, index) => {
                const reads = Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0));
                return <div className="author-dashboard-rank" key={book.id}>
                  <span>{index + 1}</span><strong>{formatBookTitle(book.title)}</strong>
                  <div className="author-dashboard-track"><i style={{ width: (reads / maxReads * 100) + '%' }} /></div>
                  <b>{fmtNum(reads)}</b>
                </div>;
              }) : <p className="eyebrow">Your book activity will appear here.</p>}
            </div>
          </section>

          <section className="author-dashboard-extra" id="promote">
            <div className="sec-head"><h2 className="h2">Promote your books</h2><Link className="link" href="/dashboard/books/new">New book</Link></div>
            <p className="eyebrow">Ready-made links, captions and graphics for sharing your published stories.</p>
            <div className="author-dashboard-promos">
              {all.filter((book) => book.status === 'published').map((book) => <PromoKit key={book.id} book={book} authorName={profile?.name || first} />)}
              {published === 0 && <p className="empty">Published books will appear here when they are ready to share.</p>}
            </div>
          </section>
        </section>
      </main>
    </>
  );
}

export default function DashboardPage() {
  return <Guard roles={['author', 'admin']}><Dashboard /></Guard>;
}
