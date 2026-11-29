'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { fmtNum, typeLabel } from '@/lib/format';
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
  const totalReads = all.reduce((a, b) => a + Math.max(0, Number(b.reads || 0) + Number(b.read_adjustment || 0)), 0);
  const published = all.filter((b) => b.status === 'published').length;
  const totalBookLikes = all.reduce((sum, book) => sum + (Number(book.like_count) || 0), 0);
  const totalChapterLikes = all.reduce((sum, book) => sum + (book.chapters || []).reduce((chapterSum, chapter) => chapterSum + (Number(chapter.like_count) || 0), 0), 0);
  const totalSaves = Object.values(saves).reduce((sum, count) => sum + (Number(count) || 0), 0);
  const wordMilestones = [5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000];
  const nextWordMilestone = publishedWords === null ? null : wordMilestones.find((milestone) => milestone > publishedWords) || null;
  const first = (profile.name || '').split(' ')[0] || profile.name;

  return (
    <>
      <div className="stack">
        <h1 className="h1">Welcome back, {first}</h1>
        <div className="row">
          <Link className="btn" href="/dashboard/books/new">Create New Book</Link>
          <Link className="btn ghost" href={'/author/' + profile.username}>View public page</Link>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><span className="mono">Total reads</span><b>{fmtNum(totalReads)}</b></div>
        <div className="stat"><span className="mono">Books</span><b>{all.length}</b></div>
        <div className="stat"><span className="mono">Published</span><b>{published}</b></div>
        <div className="stat"><span className="mono">Followers</span><b>{stats ? fmtNum(stats.followers) : '0'}</b></div>
      </div>
      <section className="card stack">
        <div className="sechead"><h2 className="h2">Your Word Journey</h2><span className="badge">Published writing</span></div>
        <div className="stats">
          <div className="stat"><span className="mono">Total published words</span><b>{publishedWords === null ? '—' : fmtNum(publishedWords)}</b></div>
          <div className="stat"><span className="mono">Next milestone</span><b>{publishedWords === null ? '—' : nextWordMilestone ? fmtNum(nextWordMilestone) : '1M+ reached'}</b></div>
        </div>
        <p className="fine">{publishedWords === null ? 'Word Journey is waiting for its database setup. Run the migration listed in the release notes.' : nextWordMilestone ? fmtNum(Math.max(0, nextWordMilestone - publishedWords)) + ' more published words to your next milestone.' : 'You have passed every current Word Journey milestone. Congratulations!'}</p>
        <p className="fine">Only published chapters in published text books count. Drafts, unpublished books and comic pages are excluded.</p>
      </section>
      <p className="fine">A read counts the first time a signed-in reader opens any chapter of your book.</p>

      <section className="card">
        <div className="sechead"><h2 className="h2">Author earnings</h2><span className="badge">Sparks · Live</span></div>
        <p className="muted">Readers can now support your stories with Sparks. Your earnings are recorded in your author wallet.</p>
        <Link className="btn" href="/dashboard/earnings">View author wallet</Link>
        <p className="fine">You receive 90% of eligible reader support; Palixia retains 10%. Withdrawals are not open yet.</p>
      </section>

      <section>
        <div className="sechead"><h2 className="h2">Reader engagement</h2></div>
        <div className="stats">
          <div className="stat"><span className="mono">Book likes</span><b>{fmtNum(totalBookLikes)}</b></div>
          <div className="stat"><span className="mono">Chapter likes</span><b>{fmtNum(totalChapterLikes)}</b></div>
          <div className="stat"><span className="mono">Bookmarks</span><b>{fmtNum(totalSaves)}</b></div>
          <div className="stat"><span className="mono">Comments</span><b>{fmtNum(commentCount)}</b></div>
        </div>
        <p className="fine" style={{ marginTop: '0.5rem' }}>These totals help you see how readers are responding to your published work.</p>
      </section>

      {failed && <p className="notice">We could not load your books. Check your connection and refresh.</p>}
      {books === null && <p className="muted">Loading...</p>}

      {books && books.length === 0 && !failed && (
        <Empty title="You haven't published anything yet." text="Start with a title, a cover and a description, then add your first chapter." href="/dashboard/books/new" cta="Create Your First Book" />
      )}

      {books && books.length > 0 && (
        <section className="stack">
          <div>
            <h2 className="h2">Promote your books</h2>
            <p className="muted" style={{ marginTop: '.35rem' }}>Every published book has its own ready-made sharing kit. Copy your link, share a caption or download a promotional graphic.</p>
          </div>
          <div className="stack">
            {books.filter((book) => book.status === 'published').map((book) => (
              <PromoKit key={book.id} book={book} authorName={profile.name} />
            ))}
          </div>
        </section>
      )}

      {books && books.length > 0 && (
        <section>
          <div className="sechead"><h2 className="h2">Your books</h2></div>
          <div className="tablewrap">
            <table>
              <thead>
                <tr><th>Book</th><th>Format</th><th>Publishing</th><th>Story</th><th className="num">Chapters</th><th className="num">Reads</th><th className="num">Likes</th><th className="num">Saves</th><th /></tr>
              </thead>
              <tbody>
                {books.map((b) => {
                  const live = (b.chapters || []).filter((c) => c.status === 'published').length;
                  return (
                    <tr key={b.id}>
                      <td><div className="tcell"><div style={{ width: '2.4rem' }}><Cover b={{ ...b, author_name: '' }} /></div><b style={{ overflowWrap: 'anywhere' }}>{b.title}</b></div></td>
                      <td>{typeLabel(b.book_type)}</td>
                      <td><span className={'badge ' + (b.status === 'published' ? 'live' : 'draft')}>{b.status === 'published' ? 'Published' : b.status === 'draft' ? 'Draft' : 'Unpublished'}</span></td>
                      <td><span className="badge">{b.story_status === 'completed' ? 'Completed' : b.story_status === 'hiatus' ? 'On hiatus' : 'Ongoing'}</span></td>
                      <td className="num">{live} / {(b.chapters || []).length}</td>
                      <td className="num">{fmtNum(Math.max(0, Number(b.reads || 0) + Number(b.read_adjustment || 0)))}</td>
                      <td className="num">{fmtNum(b.like_count || 0)}</td>
                      <td className="num">{saves[b.id] || 0}</td>
                      <td><Link className="btn ghost small" href={'/dashboard/books/' + b.id}>Manage</Link></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="fine" style={{ marginTop: '0.5rem' }}>Chapters shows published / total.</p>
        </section>
      )}
    </>
  );
}

export default function DashboardPage() {
  return <Guard roles={['author', 'admin']}><Dashboard /></Guard>;
}
