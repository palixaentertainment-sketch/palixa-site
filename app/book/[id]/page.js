'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { friendly } from '@/lib/errors';
import { fmtNum, typeLabel, formatBookTitle } from '@/lib/format';
import Cover from '@/components/Cover';
import Avatar from '@/components/Avatar';
import Empty from '@/components/Empty';
import LikeButton from '@/components/LikeButton';
import ProfileBadge from '@/components/ProfileBadge';
import ReleaseJourney from '@/components/ReleaseJourney';
import TipAuthor from '@/components/TipAuthor';

export default function BookPage() {
  const { id } = useParams();
  const { user, profile } = useAuth();
  const [book, setBook] = useState(undefined);
  const [chapters, setChapters] = useState([]);
  const [stats, setStats] = useState(null);
  const [saved, setSaved] = useState(false);
  const [following, setFollowing] = useState(false);
  const [progress, setProgress] = useState(null);
  const [marked, setMarked] = useState({});
  const [msg, setMsg] = useState('');
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [authorBadge, setAuthorBadge] = useState(null);

  const load = useCallback(async () => {
    setLoadError('');
    const bookId = Array.isArray(id) ? id[0] : id;
    if (!bookId) {
      setBook(null);
      return;
    }

    // Fetch the book first. Avoid nested PostgREST joins here: a missing or
    // differently named relationship can make a real book look unpublished/missing.
    const { data, error } = await supabase
      .from('books')
      .select('id,author_id,title,description,cover_url,book_type,status,story_status,reads,read_adjustment,is_sample,genre_id,like_count')
      .eq('id', bookId)
      .maybeSingle();

    if (error) {
      console.error('Palixia book lookup failed:', error);
      setLoadError(friendly(error) || 'Please try again in a moment.');
      setBook(null);
      return;
    }
    if (!data) {
      setBook(null);
      return;
    }

    // Render the core book details immediately; optional metadata should not
    // make readers wait before they can see the title, cover, and description.
    setBook({ ...data, profiles: null, genres: null });

    const [authorResult, genreResult, chaptersResult, statsResult, badgeResult] = await Promise.all([
      supabase.from('profiles').select('id,name,username,avatar_url,bio').eq('id', data.author_id).maybeSingle(),
      data.genre_id
        ? supabase.from('genres').select('name,slug').eq('id', data.genre_id).maybeSingle()
        : Promise.resolve({ data: null, error: null }),
      supabase.from('chapters').select('id,chapter_number,title,content,status,reads,created_at,updated_at').eq('book_id', bookId).order('chapter_number'),
      supabase.rpc('author_stats', { p_author: data.author_id }),
      supabase.from('profile_badges').select('badge_type').eq('profile_id', data.author_id).maybeSingle(),
    ]);

    if (authorResult.error) console.warn('Palixia author details unavailable:', authorResult.error);
    if (genreResult.error) console.warn('Palixia genre details unavailable:', genreResult.error);
    if (chaptersResult.error) console.warn('Palixia chapters unavailable:', chaptersResult.error);
    if (statsResult.error) console.warn('Palixia author stats unavailable:', statsResult.error);

    setBook((current) => current && current.id === data.id
      ? { ...current, profiles: authorResult.data || null, genres: genreResult.data || null }
      : current);
    setChapters(chaptersResult.data || []);
    setStats(statsResult.data || null);
    setAuthorBadge(badgeResult.data ? badgeResult.data.badge_type : null);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!user || !book) return;
    (async () => {
      const [bm, fl, pr] = await Promise.all([
        supabase.from('bookmarks').select('chapter_id').eq('user_id', user.id).eq('book_id', id),
        supabase.from('follows').select('id').eq('user_id', user.id).eq('author_id', book.author_id).maybeSingle(),
        supabase.from('reading_progress').select('chapter_id,progress').eq('user_id', user.id).eq('book_id', id).maybeSingle(),
      ]);
      const rows = bm.data || [];
      setSaved(rows.some((r) => !r.chapter_id));
      const m = {};
      rows.forEach((r) => { if (r.chapter_id) m[r.chapter_id] = true; });
      setMarked(m);
      setFollowing(Boolean(fl.data));
      setProgress(pr.data || null);
    })();
  }, [user, book, id]);

  async function toggleSave() {
    if (!user) { setMsg('Log in to save books to your library.'); return; }
    setMsg('');
    if (saved) {
      const { error } = await supabase.from('bookmarks').delete().eq('user_id', user.id).eq('book_id', id).is('chapter_id', null);
      if (error) { setMsg(friendly(error)); return; }
      setSaved(false);
    } else {
      const { error } = await supabase.from('bookmarks').insert({ user_id: user.id, book_id: id, chapter_id: null });
      if (error) { setMsg(friendly(error)); return; }
      setSaved(true);
    }
  }

  async function shareBook() {
    setMsg('');
    const url = typeof window !== 'undefined' ? window.location.href : '';
    const shareData = { title: book.title, text: 'Read ' + book.title + ' on Palixia', url };
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        setMsg('Book link copied. Share it with your friends.');
        return;
      }
      setMsg('Copy this book link to share: ' + url);
    } catch (error) {
      if (error && error.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(url);
        setMsg('Book link copied. Share it with your friends.');
      } catch {
        setMsg('Copy this book link to share: ' + url);
      }
    }
  }

  async function reportBook() {
    if (!user) { setMsg('Log in to report this book.'); return; }
    const reason = window.prompt('Why are you reporting this book?');
    if (reason === null) return;
    if (reason.trim().length < 3) { setMsg('Please enter a short reason for the report.'); return; }
    const { error } = await supabase.rpc('submit_moderation_report', { p_target_type: 'book', p_target_id: book.id, p_reason: reason.trim().slice(0, 500) });
    setMsg(error ? 'The report could not be saved. Please try again.' : 'Your report has been sent to Palixia moderation.');
  }

  async function toggleFollow() {
    if (!user) { setMsg('Log in to follow authors.'); return; }
    if (user.id === book.author_id) { setMsg('You cannot follow yourself.'); return; }
    setMsg('');
    if (following) {
      const { error } = await supabase.from('follows').delete().eq('user_id', user.id).eq('author_id', book.author_id);
      if (error) { setMsg(friendly(error)); return; }
      setFollowing(false);
      setStats((s) => (s ? { ...s, followers: Math.max(0, s.followers - 1) } : s));
    } else {
      const { error } = await supabase.from('follows').insert({ user_id: user.id, author_id: book.author_id });
      if (error) { setMsg(friendly(error)); return; }
      setFollowing(true);
      setStats((s) => (s ? { ...s, followers: s.followers + 1 } : s));
    }
  }

  if (book === undefined) return <p className="muted">Loading...</p>;
  if (book === null) {
    return <Empty title={loadError ? "We couldn't load this book." : "We could not find that book."} text={loadError || "It may have been unpublished or the link may be wrong."} href="/discover" cta="Discover Stories" />;
  }

  const author = book.profiles;
  const isOwner = user && user.id === book.author_id;
  const live = chapters.filter((c) => c.status === 'published');
  const totalWords = book.book_type === 'text'
    ? live.reduce((total, chapter) => total + (String(chapter.content || '').trim().match(/\S+/g) || []).length, 0)
    : null;
  const visible = isOwner ? chapters : live;
  const first = live[0] || visible[0];
  const resumeId = progress && progress.chapter_id && live.some((c) => c.id === progress.chapter_id) ? progress.chapter_id : null;
  const readTarget = resumeId || (first && first.id);

  return (
    <>
      <div className="book-detail-page">
      {book.status !== 'published' && (
        <p className="notice">
          This book is {book.status === 'draft' ? 'a draft' : 'unpublished'}, so only you can see it.{' '}
          <Link className="linkbtn" href={'/dashboard/books/' + book.id}>Manage this book</Link>
        </p>
      )}

      <div className="bhead">
        <Cover b={{ ...book, author_name: author && author.name }} showTags={false} />
        <div className="stack">
          <p className="mono book-detail-eyebrow">{book.genres ? book.genres.name : 'Story'} <span>·</span> {(book.story_status || 'ongoing') === 'completed' ? 'Completed' : (book.story_status || 'ongoing') === 'hiatus' ? 'Hiatus' : 'Ongoing'}</p>
          <h1 className="h1">{formatBookTitle(book.title)}</h1>
          <p className="muted">by <Link className="linkbtn" href={'/author/' + (author ? author.username : '')}>{author ? author.name : 'Unknown'}</Link>{' '}<ProfileBadge type={authorBadge} /></p>
          <dl className="facts">
            <div><dt>Chapters</dt><dd>{live.length}</dd></div>
            {totalWords !== null && <div><dt>Words</dt><dd>{fmtNum(totalWords)}</dd></div>}
            <div><dt>Reads</dt><dd>{fmtNum(Math.max(0, Number(book.reads || 0) + Number(book.read_adjustment || 0)))}</dd></div>
          </dl>
        </div>
      </div>

      <div className="book-detail-actions">
        {readTarget ? (
          <Link className="btn book-read-primary" href={'/read/' + readTarget}>{resumeId ? 'Continue reading' : 'Read Now'}</Link>
        ) : (
          <button type="button" className="btn book-read-primary" disabled>No chapters yet</button>
        )}
        <div className="book-action-tools" aria-label="Book actions" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 'clamp(.18rem, 1.2vw, .45rem)' }}>
          <LikeButton kind="book" id={book.id} count={book.like_count} authorId={book.author_id} className="book-action-tool" />
          {first ? (
            <Link className="book-action-tool" href={'/read/' + first.id + '#comments'} aria-label="Comment on this book">
              <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/></svg>
              <span>Comment</span>
            </Link>
          ) : (
            <span className="book-action-tool" aria-disabled="true" style={{ opacity: .45 }}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"/></svg>
              <span>Comment</span>
            </span>
          )}
          <button type="button" className="book-action-tool" onClick={shareBook} aria-label="Share book">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
            <span>Share</span>
          </button>
          <button type="button" className={'book-action-tool' + (saved ? ' on' : '')} aria-pressed={saved} onClick={toggleSave} aria-label={saved ? 'Remove saved book' : 'Save book'}>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill={saved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.75h12a1 1 0 0 1 1 1V21l-7-4.5L5 21V4.75a1 1 0 0 1 1-1Z"/></svg>
            <span>{saved ? 'Saved' : 'Save'}</span>
          </button>
          {!isOwner && (
            <button type="button" className={'book-action-tool' + (following ? ' on' : '')} aria-pressed={following} onClick={toggleFollow} aria-label={following ? 'Unfollow author' : 'Follow author'}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="4"/><path d="M3 21v-1a6 6 0 0 1 6-6h1"/><path d="M19 8v6M16 11h6"/></svg>
              <span>{following ? 'Following' : 'Follow'}</span>
            </button>
          )}
          {isOwner && <Link className="book-action-tool" href={'/dashboard/books/' + book.id}><span aria-hidden="true">✎</span><span>Edit</span></Link>}
        </div>
        {user && user.id !== book.author_id && <button type="button" className="book-report-link" onClick={reportBook}>Report book</button>}
      </div>
      {resumeId && progress && <p className="fine">You are {progress.progress}% through this book.</p>}
      {msg && <p className="msg-err" role="alert">{msg} {!user && <Link className="linkbtn" href={'/login?next=/book/' + id}>Log in</Link>}</p>}

      <section className="stack">
        <h2 className="h2">Synopsis</h2>
        <div className="book-description" style={{ maxWidth: '40rem' }}>
          <p className={descriptionExpanded ? 'book-description-text expanded' : 'book-description-text'}>{book.description || 'The author has not added a description yet.'}</p>
          {book.description && book.description.length > 180 && (
            <button type="button" className="linkbtn book-description-toggle" aria-expanded={descriptionExpanded} onClick={() => setDescriptionExpanded((value) => !value)}>
              {descriptionExpanded ? 'Read less' : 'Read more'}
            </button>
          )}
        </div>
      </section>

      <ReleaseJourney chapters={visible} />

      <section className="chapter-navigator">
        <div className="chapter-navigator-head">
          <div>
            <p className="chapter-navigator-kicker">EXPLORE THE BOOK</p>
            <h2 className="h2">Chapters</h2>
          </div>
          <span className="chapter-count">{visible.length} {visible.length === 1 ? 'chapter' : 'chapters'}</span>
        </div>
        {visible.length === 0 ? (
          <p className="empty">No chapters have been published yet. Check back soon.</p>
        ) : (
          <ol className="chap editorial-chapters">
            {visible.map((c) => {
              const isCurrent = resumeId === c.id;
              return (
                <li key={c.id} className={isCurrent ? 'is-current' : ''}>
                  <Link href={'/read/' + c.id} aria-current={isCurrent ? 'location' : undefined}>
                    <span className="chapter-number">{String(c.chapter_number).padStart(2, '0')}</span>
                    <span className="chapter-link-copy">
                      <span className="chapter-link-title">Chapter {c.chapter_number} <span aria-hidden="true">—</span> {c.title || 'Untitled chapter'}</span>
                      {isCurrent && <span className="chapter-current-label">Continue reading</span>}
                    </span>
                    <span className="chapter-link-meta">
                      {c.status === 'draft' ? <span className="badge draft">Draft</span> : !user && book.status === 'published' && c.status === 'published' ? <span className="badge">Sign in to read</span> : marked[c.id] ? <span className="badge">Bookmarked</span> : null}
                      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {!isOwner && (
        <section className="tip-author-section" aria-label="Support the author">
          <div className="tip-author-section-copy">
            <h2>Palixia Sparks</h2>
            <p>Readers can support independent authors through Sparks on Palixia.</p>
          </div>
          <TipAuthor authorName={author?.name} authorId={book.author_id} authorAvatar={author?.avatar_url} bookId={book.id} />
        </section>
      )}

      {author && (
        <section>
          <div className="sechead"><h2 className="h2">About the author</h2></div>
          <div className="authorbox">
            <Avatar src={author.avatar_url} name={author.name} size="4rem" />
            <div className="stack" style={{ gap: '0.5rem' }}>
              <div className="row" style={{ gap: '0.5rem' }}><b>{author.name}</b><ProfileBadge type={authorBadge} /></div>
              <p className="muted">{author.bio || 'This author has not added a bio yet.'}</p>
              <p className="fine">{stats ? stats.books + ' published ' + (stats.books === 1 ? 'book' : 'books') : ''}{isOwner && stats ? ' · ' + fmtNum(stats.followers) + ' followers' : ''}</p>
              <div><Link className="btn ghost small" href={'/author/' + author.username}>View Author</Link></div>
            </div>
          </div>
        </section>
      )}

      {profile && profile.status === 'suspended' && <p className="fine">Your account is suspended.</p>}
      </div>
    </>
  );
}
