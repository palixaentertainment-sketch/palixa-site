'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { getVisitorSessionId } from '@/lib/visitorSession';
import { friendly } from '@/lib/errors';
import LikeButton from '@/components/LikeButton';
import Comments from '@/components/Comments';
import { cleanRichHtml, richTextToDisplayHtml } from '@/lib/richText';
import { formatBookTitle } from '@/lib/format';

function load(key, fallback) {
  try { const v = window.localStorage.getItem(key); return v === null ? fallback : v; } catch (e) { return fallback; }
}
function store(key, value) {
  try { window.localStorage.setItem(key, String(value)); } catch (e) { /* storage unavailable, ignore */ }
}

export default function Reader() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [ch, setCh] = useState(undefined);
  const [book, setBook] = useState(null);
  const [sibs, setSibs] = useState([]);
  const [pages, setPages] = useState([]);
  const [pagesLoaded, setPagesLoaded] = useState(false);
  const [theme, setTheme] = useState('light');
  const [readerMode, setReaderMode] = useState('page');
  const [readerPage, setReaderPage] = useState(1);
  const [readerPageCount, setReaderPageCount] = useState(1);
  const [pageTurning, setPageTurning] = useState(false);
  const pageReaderRef = useRef(null);
  const [size, setSize] = useState(1.1);
  const [lineSpacing, setLineSpacing] = useState(1.75);
  const [panel, setPanel] = useState(false);
  const [chapterListOpen, setChapterListOpen] = useState(false);
  const [marked, setMarked] = useState(false);
  const [pct, setPct] = useState(0);
  const [msg, setMsg] = useState('');
  const [chapterHtml, setChapterHtml] = useState('');
  const barRef = useRef(null);
  const frac = useRef(0);
  const saveTimer = useRef(null);
  const restore = useRef(null);

  useEffect(() => {
    setTheme(load('palixa-rtheme', 'light') === 'dark' ? 'dark' : 'light');
    setReaderMode(load('palixa-reader-mode', 'page') === 'scroll' ? 'scroll' : 'page');
    const s = parseFloat(load('palixa-rsize', '1.1'));
    if (s >= 0.9 && s <= 1.7) setSize(s);
    const spacing = parseFloat(load('palixa-rline', '1.75'));
    if ([1.5, 1.75, 2].includes(spacing)) setLineSpacing(spacing);
  }, []);

  const fetchAll = useCallback(async () => {
    setCh(undefined);
    // Fetch the chapter and its parent book in one PostgREST request.
    // The previous two sequential requests added a full network round-trip
    // before the reader could display anything.
    const { data: row, error } = await supabase
      .from('chapters')
      .select('id,book_id,chapter_number,title,content,status,like_count,book:books!chapters_book_id_fkey(id,title,book_type,author_id,status)')
      .eq('id', id)
      .maybeSingle();
    if (error || !row || !row.book) { setCh(null); return; }
    const { book: b, ...data } = row;

    // Render the chapter immediately; chapter navigation and comic pages
    // continue loading in the background.
    setBook(b);
    setCh(data);
    setPages([]);
    setPagesLoaded(b.book_type !== 'comic');

    const requests = [
      supabase.from('chapters').select('id,chapter_number,title,status')
        .eq('book_id', data.book_id).order('chapter_number')
        .then(({ data: all }) => {
          const owner = user && user.id === b.author_id;
          setSibs((all || []).filter((c) => owner || c.status === 'published'));
        }),
    ];
    if (b.book_type === 'comic') {
      requests.push(
        supabase.from('chapter_pages').select('id,page_number,image_url,alt,width,height')
          .eq('chapter_id', id).order('page_number')
          .then(({ data: pg, error: pageError }) => {
            setPages(pg || []);
            setPagesLoaded(true);
            if (pageError) setMsg('Some comic pages could not be loaded. Please try refreshing.');
          })
      );
    }
    await Promise.all(requests);
  }, [id, user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => {
    if (!chapterListOpen) return undefined;
    function onKeyDown(event) { if (event.key === 'Escape') setChapterListOpen(false); }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [chapterListOpen]);

  useEffect(() => {
    if (ch) setChapterHtml(richTextToDisplayHtml(ch.content || ''));
  }, [ch]);

  // Per-reader state and read tracking. Wait for auth to resolve so a signed-in
  // reader is never briefly counted as a guest during initial page load.
  useEffect(() => {
    if (!ch || !book || authLoading) return;

    if (!user) {
      if (ch.status === 'published' && book.status === 'published') {
        const sessionId = getVisitorSessionId();
        if (sessionId) {
          supabase.rpc('record_guest_read', {
            p_chapter: ch.id,
            p_session_id: sessionId,
          }).then(({ error }) => {
            if (error) console.warn('Palixia guest read tracking unavailable:', error.message);
          });
        }
      }
      return;
    }

    (async () => {
      const { data: bm } = await supabase.from('bookmarks').select('id').eq('user_id', user.id).eq('chapter_id', ch.id).maybeSingle();
      setMarked(Boolean(bm));
      const { data: pr } = await supabase.from('reading_progress').select('chapter_id,progress').eq('user_id', user.id).eq('book_id', book.id).maybeSingle();
      const idx = sibs.findIndex((c) => c.id === ch.id);
      if (pr && pr.chapter_id === ch.id && sibs.length > 0 && idx > -1) {
        const f = (pr.progress / 100) * sibs.length - idx;
        restore.current = f > 0.02 && f < 0.98 ? f : null;
        // The scroll effect below may already have run, so try again once this answer arrives.
        setTimeout(() => {
          if (!restore.current) return;
          const max = document.documentElement.scrollHeight - window.innerHeight;
          if (max > 0) window.scrollTo(0, restore.current * max);
          restore.current = null;
        }, 250);
      }
    })();

    if (ch.status === 'published' && book.status === 'published') {
      supabase.rpc('record_read', { p_chapter: ch.id }).then(({ error }) => {
        if (error) console.warn('Palixia registered read tracking unavailable:', error.message);
      });
    }
  }, [user, ch, book, sibs, authLoading]);

  const index = ch ? sibs.findIndex((c) => c.id === ch.id) : -1;
  const total = sibs.length;

  const saveProgress = useCallback(() => {
    if (!user || !book || !ch || index < 0 || total === 0) return;
    if (ch.status !== 'published') return;
    const value = Math.max(0, Math.min(100, Math.round(((index + frac.current) / total) * 100)));
    supabase.from('reading_progress').upsert(
      { user_id: user.id, book_id: book.id, chapter_id: ch.id, progress: value, updated_at: new Date().toISOString() },
      { onConflict: 'user_id,book_id' }
    ).then(() => {});
  }, [user, book, ch, index, total]);

  useEffect(() => {
    if (!ch) return undefined;
    frac.current = 0;
    setPct(0);
    window.scrollTo(0, 0);
    function onScroll() {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const f = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
      frac.current = f;
      if (barRef.current) barRef.current.style.width = (f * 100).toFixed(1) + '%';
      setPct(Math.round(f * 100));
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(saveProgress, 1200);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    // Put the reader back where they stopped, once the content has had time to lay out.
    const t = setTimeout(() => {
      if (restore.current) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (max > 0) window.scrollTo(0, restore.current * max);
        restore.current = null;
      }
      onScroll();
    }, 350);
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(t); clearTimeout(saveTimer.current); };
  }, [ch, saveProgress, pages.length]);

  useEffect(() => {
    if (!ch || readerMode !== 'page') return undefined;
    const el = pageReaderRef.current;
    if (!el) return undefined;
    const measure = () => syncReaderPages();
    const frame = window.requestAnimationFrame(measure);
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (observer) observer.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      window.cancelAnimationFrame(frame);
      if (observer) observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ch, readerMode, chapterHtml, size, lineSpacing]);

  // Save on the way out of the page too.
  useEffect(() => {
    function leave() { saveProgress(); }
    window.addEventListener('pagehide', leave);
    return () => window.removeEventListener('pagehide', leave);
  }, [saveProgress]);

  async function toggleBookmark() {
    if (!user) { setMsg('Log in to bookmark chapters.'); return; }
    setMsg('');
    if (marked) {
      const { error } = await supabase.from('bookmarks').delete().eq('user_id', user.id).eq('chapter_id', ch.id);
      if (error) { setMsg(friendly(error)); return; }
      setMarked(false);
    } else {
      const { error } = await supabase.from('bookmarks').insert({ user_id: user.id, book_id: book.id, chapter_id: ch.id });
      if (error) { setMsg(friendly(error)); return; }
      setMarked(true);
    }
  }

  function setThemeTo(t) { setTheme(t); store('palixa-rtheme', t); }
  function setReaderModeTo(mode) {
    const nextMode = mode === 'scroll' ? 'scroll' : 'page';
    setReaderMode(nextMode);
    store('palixa-reader-mode', nextMode);
    setReaderPage(1);
    if (pageReaderRef.current) pageReaderRef.current.scrollTo({ left: 0, behavior: 'auto' });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function syncReaderPages() {
    const el = pageReaderRef.current;
    if (!el || readerMode !== 'page') return;
    const width = Math.max(1, el.clientWidth);
    const count = Math.max(1, Math.ceil(el.scrollWidth / width));
    const current = Math.min(count, Math.max(1, Math.round(el.scrollLeft / width) + 1));
    setReaderPageCount(count);
    setReaderPage(current);
    frac.current = count > 1 ? (current - 1) / (count - 1) : 1;
    setPct(Math.round(frac.current * 100));
    if (barRef.current) barRef.current.style.width = (frac.current * 100).toFixed(1) + '%';
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(saveProgress, 900);
  }
  function turnReaderPage(direction) {
    const el = pageReaderRef.current;
    if (!el) return;
    setPageTurning(true);
    el.scrollBy({ left: direction * el.clientWidth, behavior: 'smooth' });
    window.setTimeout(() => setPageTurning(false), 420);
  }
  function setLineSpacingTo(value) { setLineSpacing(value); store('palixa-rline', value); }
  function bump(d) {
    const next = Math.min(1.7, Math.max(0.9, Math.round((size + d) * 100) / 100));
    setSize(next); store('palixa-rsize', next);
  }

  if (ch === undefined) {
    return <div className="reader" data-rtheme={theme}><p className="wrap" style={{ padding: '2rem 16px' }}>Loading...</p></div>;
  }
  if (ch === null || !book) {
    return (
      <div className="reader" data-rtheme={theme}>
        <div className="wrap" style={{ padding: '2rem 16px', display: 'grid', gap: '1rem', justifyItems: 'start' }}>
          <p><b>We could not find that chapter.</b></p>
          <p className="muted">It may have been removed, or it may not be published yet.</p>
          <Link className="btn" href="/discover">Discover Stories</Link>
        </div>
      </div>
    );
  }

  // Campus Gist is a signup-required title; all other books keep the existing
  // three-chapter preview policy.
  const campusGistId = '844c0448-6cf3-45bd-a7c1-1aa8d1f6305c';
  const isCampusGist = book.id === campusGistId;
  const requiresSignup = isCampusGist || ch.chapter_number > 3;
  if (!user && requiresSignup && ch.status === 'published' && book.status === 'published') {
    const bookHref = '/book/' + book.id;
    const chapterHref = '/read/' + id;
    return (
      <div className="reader" data-rtheme={theme} style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', padding: '1.25rem', background: 'rgba(20, 12, 35, 0.72)' }}>
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="palixia-signup-title"
          className="panel stack"
          style={{ width: '100%', maxWidth: '27rem', padding: 'clamp(1.25rem, 5vw, 2rem)', borderRadius: '1rem', boxShadow: '0 20px 70px rgba(0,0,0,.28)', background: 'var(--surface, #fff)', color: 'var(--fg, #21182e)' }}
        >
          <p className="mono">{isCampusGist ? 'CAMPUS GIST · PALIXIA' : 'YOUR NEXT STORY STARTS HERE'}</p>
          <h1 id="palixia-signup-title" className="h1" style={{ margin: 0 }}>{isCampusGist ? 'The gist doesn’t stop here.' : 'Enjoying the story?'}</h1>
          <p>{isCampusGist ? 'Secrets are already spreading across Unity Heights. Create a free Palixia account to read Campus Gist and uncover what happens next.' : 'You’ve reached the end of the free preview. Create a free Palixia account to continue reading, follow your favourite authors, and discover more stories.'}</p>
          <div className="stack" style={{ gap: '.65rem' }}>
            <Link className="btn" href={'/signup?next=' + encodeURIComponent(chapterHref)} style={{ justifyContent: 'center' }}>Create a free account</Link>
            <Link className="btn ghost" href={'/login?next=' + encodeURIComponent(chapterHref)} style={{ justifyContent: 'center' }}>Log in</Link>
          </div>
          <Link className="linkbtn" href={bookHref} style={{ alignSelf: 'center' }}>Maybe later — back to the book</Link>
          <p className="fine" style={{ textAlign: 'center', margin: 0 }}>Free to join. Free to read.</p>
        </section>
      </div>
    );
  }

  const prev = index > 0 ? sibs[index - 1] : null;
  const next = index > -1 && index < sibs.length - 1 ? sibs[index + 1] : null;
  const isComic = book.book_type === 'comic';
  const paragraphs = (ch.content || '').replace(/\r\n?/g, '\n').split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const bookPct = total > 0 && index > -1 ? Math.round(((index + pct / 100) / total) * 100) : 0;

  return (
    <div className="reader" data-rtheme={theme}>
      <div className="rprog" aria-hidden="true"><b ref={barRef} /></div>
      <header className="rbar">
        <div className="wrap">
          <Link className="rbtn" href={'/book/' + book.id} aria-label="Exit reader">&larr; Exit</Link>
          <div className="rtitle">
            <strong>{formatBookTitle(book.title)}</strong>
            <span className="fine">Chapter {ch.chapter_number} of {total || ch.chapter_number} &middot; {bookPct}% of book</span>
          </div>
          <button type="button" className="rbtn rchapters-toggle" aria-expanded={chapterListOpen} aria-controls="reader-chapter-list" onClick={() => setChapterListOpen((open) => !open)}>Chapters <span>{total || '—'}</span></button>
          <button type="button" className="rbtn" aria-pressed={panel} aria-expanded={panel} onClick={() => setPanel(!panel)}>Aa</button>
          <button type="button" className="rbtn" aria-pressed={marked} onClick={toggleBookmark} aria-label={marked ? 'Remove bookmark' : 'Bookmark this chapter'}>{marked ? 'Saved' : 'Mark'}</button>
        </div>
      </header>
      {chapterListOpen && (
        <>
          <button type="button" className="rchapter-backdrop" aria-label="Close chapter list" onClick={() => setChapterListOpen(false)} />
          <section id="reader-chapter-list" className="rchapter-list" aria-label="Book chapters">
            <div className="rchapter-list-head">
              <div><strong>Chapters</strong><span>{total} {total === 1 ? 'chapter' : 'chapters'}</span></div>
              <button type="button" className="rbtn" onClick={() => setChapterListOpen(false)} aria-label="Close chapter list">×</button>
            </div>
            <div className="rchapter-list-items">
              {sibs.map((item) => (
                <Link
                  key={item.id}
                  href={'/read/' + item.id}
                  className={'rchapter-item' + (item.id === ch.id ? ' is-current' : '')}
                  aria-current={item.id === ch.id ? 'page' : undefined}
                  onClick={() => setChapterListOpen(false)}
                >
                  <span className="rchapter-number">{item.chapter_number}</span>
                  <span className="rchapter-name">{item.title || 'Chapter ' + item.chapter_number}</span>
                  {item.id === ch.id && <span className="rchapter-current">Reading</span>}
                </Link>
              ))}
              {sibs.length === 0 && <p className="fine">No chapters are available yet.</p>}
            </div>
          </section>
        </>
      )}
      {panel && (
        <div className="rpanel">
          <div className="wrap">
            {!isComic && (
              <>
                <button type="button" className="rbtn" onClick={() => bump(-0.1)} aria-label="Smaller text">A&minus;</button>
                <button type="button" className="rbtn" onClick={() => bump(0.1)} aria-label="Larger text">A+</button>
              </>
            )}
            <button type="button" className="rbtn" aria-pressed={theme === 'light'} onClick={() => setThemeTo('light')}>Light</button>
            <button type="button" className="rbtn" aria-pressed={theme === 'dark'} onClick={() => setThemeTo('dark')}>Dark</button>
            {!isComic && <div className="rmode-controls" role="group" aria-label="Reading mode"><span className="rspacing-label">Reading mode</span><button type="button" className="rbtn" aria-pressed={readerMode === 'page'} onClick={() => setReaderModeTo('page')}>Page</button><button type="button" className="rbtn" aria-pressed={readerMode === 'scroll'} onClick={() => setReaderModeTo('scroll')}>Scroll</button></div>}
            {!isComic && (
              <div className="rspacing-controls" role="group" aria-label="Line spacing">
                <span className="rspacing-label">Line spacing</span>
                <button type="button" className="rbtn" aria-pressed={lineSpacing === 1.5} onClick={() => setLineSpacingTo(1.5)}>Compact</button>
                <button type="button" className="rbtn" aria-pressed={lineSpacing === 1.75} onClick={() => setLineSpacingTo(1.75)}>Comfortable</button>
                <button type="button" className="rbtn" aria-pressed={lineSpacing === 2} onClick={() => setLineSpacingTo(2)}>Relaxed</button>
              </div>
            )}
          </div>
        </div>
      )}
      {ch.status !== 'published' && (
        <p className="wrap fine" style={{ paddingBlock: '0.6rem', maxWidth: '44rem' }}>Draft preview. Readers cannot see this chapter yet, and your progress is not saved.</p>
      )}
      {msg && (
        <p className="wrap msg-err" role="alert" style={{ paddingBlock: '0.6rem', maxWidth: '44rem' }}>
          {msg} {!user && <Link className="linkbtn" href={'/login?next=/read/' + id}>Log in</Link>}
        </p>
      )}

      <main className="rbody">
        <nav className="rnav rnav-top" aria-label="Chapter navigation">
          {prev ? <Link className="btn ghost" href={'/read/' + prev.id}>&larr; Previous</Link> : <span />}
          {next ? <Link className="btn" href={'/read/' + next.id}>Next chapter &rarr;</Link> : <Link className="btn ghost" href={'/book/' + book.id}>Back to book</Link>}
        </nav>
        {isComic ? (
          <div className="rstrip" aria-label={ch.title}
            onCopy={(e) => e.preventDefault()}
            onCut={(e) => e.preventDefault()}
            onContextMenu={(e) => e.preventDefault()}
            onSelectStart={(e) => e.preventDefault()}>
            {pages.length === 0 && <p className="rtext">{pagesLoaded ? 'This chapter has no pages yet.' : 'Loading pages…'}</p>}
            {pages.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={p.id}
                src={p.image_url}
                alt={p.alt || 'Page ' + p.page_number}
                width={p.width || undefined}
                height={p.height || undefined}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'auto'}
                decoding="async"
                style={p.width > 0 && p.height > 0 ? { aspectRatio: p.width + ' / ' + p.height } : undefined}
              />
            ))}
          </div>
        ) : (
          <div className={'rpage-shell' + (readerMode === 'page' ? ' is-paged' : '')}>
            <article ref={pageReaderRef} className={'rtext' + (readerMode === 'page' ? ' rtext-paged' : '') + (pageTurning ? ' is-turning' : '')} style={{ fontSize: size + 'rem', lineHeight: lineSpacing }}
              onScroll={readerMode === 'page' ? syncReaderPages : undefined}
              onCopy={(e) => e.preventDefault()}
              onCut={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
              onSelectStart={(e) => e.preventDefault()}>
              <h1>{ch.title}</h1>
              {!chapterHtml && paragraphs.length === 0 && <p>This chapter has no text yet.</p>}
              {chapterHtml ? <div className="rformatted" dangerouslySetInnerHTML={{ __html: cleanRichHtml(chapterHtml) }} /> : paragraphs.map((p, n) => <p key={n}>{p}</p>)}
            </article>
            {readerMode === 'page' && <div className="rpage-toolbar" aria-label="Page navigation"><button type="button" className="rbtn" onClick={() => turnReaderPage(-1)} disabled={readerPage <= 1} aria-label="Previous page">←</button><span>Page {readerPage} of {readerPageCount}</span><button type="button" className="rbtn" onClick={() => turnReaderPage(1)} disabled={readerPage >= readerPageCount} aria-label="Next page">→</button></div>}
          </div>
        )}

        {ch.status === 'published' && book.status === 'published' && (
          <>
            <div className="rlike"><LikeButton kind="chapter" id={ch.id} count={ch.like_count} authorId={book.author_id} /></div>
            <Comments chapterId={ch.id} authorId={book.author_id} />
          </>
        )}

        <nav className="rnav" aria-label="Chapters">
          {prev ? <Link className="btn ghost" href={'/read/' + prev.id}>&larr; Previous</Link> : <span />}
          {next ? <Link className="btn" href={'/read/' + next.id}>Next chapter &rarr;</Link> : <Link className="btn ghost" href={'/book/' + book.id}>Back to book</Link>}
        </nav>
        {ch.status === 'published' && book.status === 'published' && (
          <section
            className="spark-prelaunch-cta"
            aria-labelledby="spark-prelaunch-title"
            style={{
              marginTop: '1.5rem',
              padding: '1.15rem',
              border: '1px solid var(--line, #ded3f2)',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, var(--surface, #fff), var(--soft, #f5efff))',
              color: 'var(--fg, #21182e)',
              textAlign: 'center',
            }}
          >
            <p className="mono" style={{ margin: '0 0 .4rem', color: 'var(--accent, #7042a5)' }}>SUPPORT INDEPENDENT STORIES</p>
            <h2 id="spark-prelaunch-title" style={{ margin: '0 0 .5rem', fontSize: '1.15rem' }}>Want to give this author a Spark? ⚡</h2>
            <p style={{ margin: '0 auto .9rem', maxWidth: '38rem', color: 'var(--muted, #6d6478)', lineHeight: 1.6 }}>
              You can now support this author with Sparks on Palixia. Reading and publishing remain free.
            </p>
            <Link
              className="btn"
              href={user ? '/sparks' : '/signup?next=' + encodeURIComponent('/sparks')}
              style={{ display: 'inline-flex', justifyContent: 'center' }}
            >
              {user ? 'Get Sparks to support authors' : 'Create an account to support authors'}
            </Link>
          </section>
        )}
      </main>
    </div>
  );
}
