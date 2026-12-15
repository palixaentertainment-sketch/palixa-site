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
  const first = (profile?.name || '').split(' ')[0] || profile?.name || 'Author';
  const rankedBooks = [...all].sort((a, b) => (Number(b.reads || 0) + Number(b.read_adjustment || 0)) - (Number(a.reads || 0) + Number(a.read_adjustment || 0)));
  const topBooks = rankedBooks.slice(0, 5);

  return (
    <div className="pa">
      <main className="wrap">
        <header className="hdr">
          <div className="brand"><Logo size="header" href={null} /></div>
          <div className="hdr-tools"><ThemeToggle /><Link className="avatar" href={'/author/' + (profile?.username || '')} aria-label="View your public author page">{first.slice(0,1).toUpperCase()}</Link></div>
        </header>

        <section className="hero">
          <div className="eyebrow">PALIXIA AUTHOR STUDIO</div>
          <h1 className="h1">Welcome back, {first}.</h1>
          <p className="sub">Your stories, your readers, your journey.</p>
          <div className="hero-actions">
            <Link className="btn-primary" href="/dashboard/books/new">＋ Create a book</Link>
            <Link className="btn-secondary" href={'/author/' + (profile?.username || '')}>View public page ↗</Link>
          </div>
          <nav className="nav" aria-label="Author dashboard sections">
            <a className="pill-nav on" href="#overview">Overview</a>
            <a className="pill-nav" href="#analytics">Analytics</a>
            <a className="pill-nav" href="#books">Your books</a>
            <a className="pill-nav" href="#promotion">Promote</a>
          </nav>
        </section>

        <section className="grid2 stats" id="overview" aria-label="Author overview">
          <article className="card"><span className="lbl">Total reads</span><strong className="num">{books === null ? '—' : fmtNum(totalReads)}</strong><span className="cap">Across all your books</span></article>
          <article className="card"><span className="lbl">Your books</span><strong className="num">{books === null ? '—' : fmtNum(all.length)}</strong><span className="cap">{published} published</span></article>
          <article className="card"><span className="lbl">Followers</span><strong className="num">{stats ? fmtNum(stats.followers || 0) : '—'}</strong><span className="cap">Readers following your work</span></article>
          <article className="card"><span className="lbl">Published words</span><strong className="num">{publishedWords === null ? '—' : fmtNum(publishedWords)}</strong><span className="cap">Your writing so far</span></article>
        </section>

        <section className="journey">
          <div className="sec-head"><span className="eyebrow">KEEP THE PAGES TURNING</span><h2 className="journey-h">Your Word Journey</h2><p className="sec-p">Every published word is a step forward.</p></div>
          <div className="journey-top"><div className="journey-big">{publishedWords === null ? '—' : fmtNum(publishedWords)}<span> published words</span></div></div>
          <div className="track" role="progressbar" aria-label="Progress to next word milestone" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(wordProgress)}><div className="fill" style={{width:wordProgress+'%'}} /></div>
          <div className="between"><span>{publishedWords === null ? 'Milestone unavailable' : nextWordMilestone ? fmtNum(Math.max(0,nextWordMilestone-publishedWords))+' words to next milestone' : '1M+ milestone reached'}</span><span>{nextWordMilestone ? fmtNum(nextWordMilestone) : 'Complete'}</span></div>
          <p className="cap">Only published chapters in published text books count. Drafts, unpublished books and comic pages are excluded.</p>
        </section>

        <section className="wallet">
          <div className="wallet-top"><div><div className="wallet-eyebrow">SPARKS · AUTHOR WALLET</div><h2 className="wallet-h">Your stories can earn.</h2></div><div className="wallet-icon" aria-hidden="true">✧</div></div>
          <p className="wallet-p">Readers can support your work with Sparks. Your share is recorded in your author wallet.</p>
          <Link className="btn-wallet" href="/dashboard/earnings">View author wallet →</Link>
          <p className="wallet-p">You receive 90% of eligible reader support; Palixia retains 10%. Withdrawals are not open yet.</p>
        </section>

        <section className="sec" id="analytics">
          <div className="sec-head"><span className="eyebrow">READER RESPONSE</span><h2 className="sec-h">Engagement</h2><p className="sec-p">A quick look at how readers are responding to your published work.</p></div>
          <div className="grid2">
            <div className="card"><span className="lbl">Book likes</span><strong className="num-s">{fmtNum(totalBookLikes)}</strong></div>
            <div className="card"><span className="lbl">Chapter likes</span><strong className="num-s">{fmtNum(totalChapterLikes)}</strong></div>
            <div className="card"><span className="lbl">Bookmarks</span><strong className="num-s">{fmtNum(totalSaves)}</strong></div>
            <div className="card"><span className="lbl">Comments</span><strong className="num-s">{fmtNum(commentCount)}</strong></div>
          </div>
          <div className="sec-head"><h2 className="sec-h">Most-read stories</h2><p className="sec-p">Your most-read books, based on recorded reads.</p></div>
          {books === null && <p className="empty-note">Loading your author studio…</p>}
          {failed && <p className="empty-note">We could not load your books. Check your connection and refresh.</p>}
          {books && topBooks.length > 0 ? <div className="list">{topBooks.map((book,index)=><article className="row" key={book.id}><div className="cover"><Cover b={{...book,author_name:''}} /></div><div className="row-main"><strong className="row-title">{index+1}. {formatBookTitle(book.title)}</strong><div className="row-meta"><span>{fmtNum(Math.max(0,Number(book.reads||0)+Number(book.read_adjustment||0)))} reads</span><span>{fmtNum(book.like_count||0)} likes</span></div></div><Link className="btn-out" href={'/dashboard/books/'+book.id}>Manage</Link></article>)}</div> : books && <p className="empty-note">Your book activity will appear here.</p>}
        </section>

        <section className="sec" id="promotion">
          <div className="sec-head"><span className="eyebrow">HELP YOUR STORIES TRAVEL</span><h2 className="sec-h">Promotional toolkit</h2><p className="sec-p">Ready-made links, captions and graphics for sharing your published books.</p></div>
          {books && books.filter(book=>book.status==='published').length ? <div className="list">{books.filter(book=>book.status==='published').map(book=><PromoKit key={book.id} book={book} authorName={profile?.name} />)}</div> : <p className="empty-note">{books===null?'Loading your books…':'Your published books will appear here.'}</p>}
        </section>

        <section className="sec" id="books">
          <div className="sec-head"><span className="eyebrow">YOUR LIBRARY AS A CREATOR</span><h2 className="sec-h">Your books</h2><p className="sec-p">Manage publishing, chapters and the performance of every story.</p></div>
          {books===null && <p className="empty-note">Loading your books…</p>}
          {books && books.length===0 && !failed && <Empty title="Your next story starts here." text="Create a title, add a cover and description, then publish your first chapter." href="/dashboard/books/new" cta="Create your first book" />}
          {books && books.length>0 && <div className="list">{books.map(book=>{const live=(book.chapters||[]).filter(ch=>ch.status==='published').length;const reads=Math.max(0,Number(book.reads||0)+Number(book.read_adjustment||0));return <article className="row" key={book.id}><div className="cover"><Cover b={{...book,author_name:''}} /></div><div className="row-main"><strong className="row-title">{formatBookTitle(book.title)}</strong><div className="tags"><span className={'tag '+(book.status==='published'?'pub':'draft')}>{book.status==='published'?'Published':book.status==='draft'?'Draft':'Unpublished'}</span><span className="tag stage">{book.story_status==='completed'?'Completed':book.story_status==='hiatus'?'On hiatus':'Ongoing'}</span></div><div className="row-meta"><span>{typeLabel(book.book_type)}</span><span>{live}/{(book.chapters||[]).length} chapters</span><span>{fmtNum(reads)} reads</span><span>{fmtNum(saves[book.id]||0)} saves</span></div></div><Link className="btn-out" href={'/dashboard/books/'+book.id}>Manage</Link></article>})}</div>}
        </section>
        <footer className="foot">Palixia Author Studio</footer>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  return <Guard roles={['author','admin']}><Dashboard /></Guard>;
}
