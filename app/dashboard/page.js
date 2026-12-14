'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { fmtNum, typeLabel, formatBookTitle } from '@/lib/format';
import Guard from '@/components/Guard';
import Empty from '@/components/Empty';

function Dashboard() {
  const { user, profile } = useAuth();
  const [books, setBooks] = useState(null);
  const [stats, setStats] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      const [b, s] = await Promise.all([
        supabase.from('books').select('id,title,cover_url,book_type,status,story_status,reads,read_adjustment,like_count,chapters(id,status)').eq('author_id', user.id).order('updated_at', { ascending: false }),
        supabase.rpc('author_stats', { p_author: user.id }),
      ]);
      if (!active) return;
      if (b.error) { setFailed(true); setBooks([]); return; }
      setBooks(b.data || []);
      setStats(s.data || null);
    })();
    return () => { active = false; };
  }, [user]);

  const all = books || [];
  const totalReads = all.reduce((sum, book) => sum + Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0)), 0);
  const published = all.filter(book => book.status === 'published').length;
  const totalChapters = all.reduce((sum, book) => sum + (book.chapters || []).filter(ch => ch.status === 'published').length, 0);
  const firstBook = all.find(book => book.status === 'published') || all[0];
  const authorName = profile?.name || 'Author';
  const initial = authorName.trim().charAt(0).toUpperCase() || 'A';

  return (
    <div className="author-studio-exact">
      <header className="topbar">
        <div className="bar">
          <Link className="exit" href="/">‹ Palixia</Link>
          <span className="eyebrow">Author studio</span>
        </div>
        <nav className="seg" aria-label="Author studio navigation">
          <Link href="/dashboard" aria-current="page">Home</Link>
          <Link href="/dashboard#your-books">Books</Link>
          <Link href="/dashboard#studio-stats">Stats</Link>
          <Link href="/dashboard#promote">Promote</Link>
        </nav>
      </header>

      <main className="page">
        <section className="tab">
          <div className="head">
            <div><div className="eyebrow">Welcome back</div><h1 className="title">{authorName}</h1></div>
            <div className="avatar">{initial}</div>
          </div>

          {firstBook ? (
            <div className="card continue">
              <div className="top">
                <div className="cover" style={{ backgroundImage: firstBook.cover_url ? `url("${firstBook.cover_url}")` : undefined, backgroundSize: 'cover', backgroundPosition: 'center' }}>
                  {!firstBook.cover_url && formatBookTitle(firstBook.title).charAt(0)}
                </div>
                <div className="continue-info">
                  <div className="label">Continue writing</div>
                  <div className="h2">{formatBookTitle(firstBook.title)}</div>
                  <div className="eyebrow">{(firstBook.chapters || []).filter(ch => ch.status === 'published').length} published chapters</div>
                </div>
              </div>
              <Link className="btn" href={`/dashboard/books/${firstBook.id}`}>Manage your book</Link>
            </div>
          ) : (
            <div className="card continue">
              <div><div className="label">Your writing space</div><div className="h2">Your next story starts here.</div></div>
              <Link className="btn" href="/dashboard/books/new">Create your first book</Link>
            </div>
          )}

          <div className="card studio-overview" id="studio-stats">
            <div className="label">Your progress</div>
            <div className="hero-num num">{books === null ? '—' : fmtNum(totalReads)}</div>
            <div className="eyebrow">Total reads across your books</div>
            <div className="trio">
              <div><b className="num">{books === null ? '—' : fmtNum(all.length)}</b><span>Books</span></div>
              <div><b className="num">{books === null ? '—' : fmtNum(published)}</b><span>Published</span></div>
              <div><b className="num">{books === null ? '—' : fmtNum(totalChapters)}</b><span>Chapters</span></div>
            </div>
          </div>

          <div className="actions" id="promote">
            <Link className="act" href="/dashboard/books/new"><span className="tile">＋</span><span>New book</span></Link>
            <Link className="act" href="/dashboard/earnings"><span className="tile">₦</span><span>Wallet</span></Link>
            <Link className="act" href="/dashboard#your-books"><span className="tile">▤</span><span>My books</span></Link>
            <Link className="act" href={profile?.username ? `/author/${profile.username}` : '/dashboard'}><span className="tile">↗</span><span>My page</span></Link>
          </div>

          <div className="sec-head" id="your-books">
            <div><div className="label">Your library</div><h2 className="h2">Your books</h2></div>
            <Link className="link" href="/dashboard/books/new">＋ Add book</Link>
          </div>

          {failed && <p className="empty">We could not load your books. Check your connection and refresh.</p>}
          {books === null && <p className="empty">Loading your books…</p>}
          {books && books.length === 0 && !failed && (
            <Empty title="Your next story starts here." text="Create a title, add a cover and description, then publish your first chapter." href="/dashboard/books/new" cta="Create your first book" />
          )}
          {books && books.length > 0 && (
            <div className="list">
              {all.map(book => {
                const live = (book.chapters || []).filter(ch => ch.status === 'published').length;
                const reads = Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0));
                const storyStatus = book.story_status === 'completed' ? 'Completed' : book.story_status === 'hiatus' ? 'Hiatus' : 'Ongoing';
                return (
                  <Link className="row" href={`/dashboard/books/${book.id}`} key={book.id}>
                    <span className="cover" style={{ background: book.cover_url ? `center / cover no-repeat url("${book.cover_url}")` : '#3A1F63' }}>{!book.cover_url && formatBookTitle(book.title).charAt(0)}</span>
                    <span className="info">
                      <span className="name">{formatBookTitle(book.title)}</span>
                      <span className="meta"><i className="dot" style={{ background: book.status === 'published' ? 'var(--ok)' : 'var(--warn)' }} />{storyStatus} · {live} chapters · {typeLabel(book.book_type)}</span>
                    </span>
                    <span className="reads"><b className="num">{fmtNum(reads)}</b><span>reads</span></span>
                  </Link>
                );
              })}
            </div>
          )}
          <div className="card studio-footer-stats">
            <div className="sec-head"><h2 className="h2">Readers</h2><span className="eyebrow">Your audience</span></div>
            <div className="trio">
              <div><b className="num">{stats ? fmtNum(stats.followers || 0) : '—'}</b><span>Followers</span></div>
              <div><b className="num">{books === null ? '—' : fmtNum(all.reduce((n,b) => n + (Number(b.like_count) || 0), 0))}</b><span>Book likes</span></div>
              <div><b className="num">{books === null ? '—' : fmtNum(totalChapters)}</b><span>Chapters</span></div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return <Guard roles={['author', 'admin']}><Dashboard /></Guard>;
}
