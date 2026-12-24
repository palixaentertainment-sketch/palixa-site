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
import PassageComments from '@/components/PassageComments';
import TipAuthor from '@/components/TipAuthor';
import { cleanRichHtml, richTextToDisplayHtml } from '@/lib/richText';
import { formatBookTitle } from '@/lib/format';
import '../reader-immersive.css';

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
  const [loadError, setLoadError] = useState('');
  const [book, setBook] = useState(null);
  const [authorProfile, setAuthorProfile] = useState(null);
  const [sibs, setSibs] = useState([]);
  const [pages, setPages] = useState([]);
  const [pagesLoaded, setPagesLoaded] = useState(false);
  const [theme, setTheme] = useState('light');
  const [size, setSize] = useState(1.1);
  const [lineSpacing, setLineSpacing] = useState(1.75);
  const [panel, setPanel] = useState(false);
  const [chapterListOpen, setChapterListOpen] = useState(false);
  const [marked, setMarked] = useState(false);
  const [pct, setPct] = useState(0);
  const [commentCount, setCommentCount] = useState(null);
  const [msg, setMsg] = useState('');
  const [chapterHtml, setChapterHtml] = useState('');
  const [barsHidden, setBarsHidden] = useState(false);
  const barRef = useRef(null);
  const frac = useRef(0);
  const saveTimer = useRef(null);
  const restore = useRef(null);

  useEffect(() => {
    let lastY = window.scrollY;
    function handleReaderScroll() {
      const y = window.scrollY;
      const nearEnd = y > document.documentElement.scrollHeight - window.innerHeight - 220;
      if (nearEnd || y < 48 || y < lastY - 6) setBarsHidden(false);
      else if (y > lastY + 6) setBarsHidden(true);
      lastY = y;
    }
    window.addEventListener('scroll', handleReaderScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleReaderScroll);
  }, []);

  useEffect(() => {
    if (!panel) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    function closeOnEscape(event) {
      if (event.key === 'Escape') setPanel(false);
    }
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [panel]);

  useEffect(() => {
    setTheme(load('palixa-rtheme', 'light') === 'dark' ? 'dark' : 'light');
    const s = parseFloat(load('palixa-rsize', '1.1'));
    if (s >= 0.9 && s <= 1.7) setSize(s);
    const spacing = parseFloat(load('palixa-rline', '1.75'));
    if ([1.5, 1.75, 2].includes(spacing)) setLineSpacing(spacing);
  }, []);

  const fetchAll = useCallback(async () => {
    setCh(undefined);
    setLoadError('');
    try {
      // Fetch the chapter and its parent book in one PostgREST request.
      // This avoids an extra network round-trip before the reader can display.
      const { data: row, error } = await supabase
        .from('chapters')
        .select('id,book_id,chapter_number,title,content,status,like_count,book:books!chapters_book_id_fkey(id,title,book_type,author_id,status)')
        .eq('id', id)
        .maybeSingle();
      if (error || !row || !row.book) {
        setLoadError(error ? 'The chapter could not load. Check your connection and try again.' : '');
        setCh(null);
        return;
      }
      const { book: b, ...data } = row;

      // Render the chapter immediately; navigation and comic pages load separately.
      setBook(b);
      setAuthorProfile(null);
      setCh(data);
      setPages([]);
      setPagesLoaded(b.book_type !== 'comic');

      const requests = [
        supabase.from('profiles').select('name,avatar_url').eq('id', b.author_id).maybeSingle()
          .then(({ data: profile }) => setAuthorProfile(profile || null))
          .catch(() => setAuthorProfile(null)),
        supabase.from('chapters').select('id,chapter_number,title,status')
          .eq('book_id', data.book_id).order('chapter_number')
          .then(({ data: all, error: siblingError }) => {
            if (siblingError) console.warn('[Palixia Reader] Chapter list could not load:', siblingError);
            const owner = user && user.id === b.author_id;
            setSibs((all || []).filter((c) => owner || c.status === 'published'));
          }).catch((error) => {
            console.warn('[Palixia Reader] Chapter list request failed:', error);
            setSibs([]);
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
            }).catch((error) => {
              console.warn('[Palixia Reader] Comic pages request failed:', error);
              setPagesLoaded(true);
              setMsg('Some comic pages could not be loaded. Please try refreshing.');
            })
        );
      }
      await Promise.allSettled(requests);
    } catch (error) {
      console.error('[Palixia Reader] Chapter request failed:', error);
      setLoadError('The chapter could not load. Check your connection and try again.');
      setCh(null);
      setPagesLoaded(true);
    }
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

  // Save on the way out of the page too.
  useEffect(() => {
    function leave() { saveProgress(); }
    window.addEventListener('pagehide', leave);
    return () => window.removeEventListener('pagehide', leave);
  }, [saveProgress]);

  async function shareChapter() {
    const chapterTitle = ch.title || "Chapter " + ch.chapter_number;
    const shareUrl = window.location.origin + "/read/" + ch.id;
    const shareData = {
      title: (book.title || "A Palixia story") + " — " + chapterTitle,
      text: "Read " + chapterTitle + " on Palixia.",
      url: shareUrl,
    };
    try {
      if (navigator.share) await navigator.share(shareData);
      else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setMsg("Chapter link copied.");
      } else {
        setMsg("Sharing is not available on this device.");
      }
    } catch (error) {
      if (error?.name !== "AbortError") setMsg("Could not share this chapter. Please try again.");
    }
  }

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
          <p className="muted">{loadError || 'It may have been removed, or it may not be published yet.'}</p>
          {loadError && <button type="button" className="btn ghost" onClick={fetchAll}>Try again</button>}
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
      <div id="prog" className="reader-progress"><b ref={barRef} /></div>

      <header className={"top" + (barsHidden ? " hide" : "")} id="top">
        <Link className="icon" href={"/book/" + book.id} aria-label="Exit book">←</Link>
        <div className="lbl">Chapter {ch.chapter_number} <span>of {total || ch.chapter_number}</span></div>
        <button type="button" className="icon aa" aria-label="Open reading settings" aria-expanded={panel} aria-controls="reader-settings" onClick={() => { setBarsHidden(false); setChapterListOpen(false); setPanel(true); }}>Aa</button>
      </header>

      {chapterListOpen && (
        <>
          <button type="button" className="scrim" aria-label="Close chapters" onClick={() => setChapterListOpen(false)} />
          <section className="sheet open" role="dialog" aria-label="Chapters">
            <div className="grab" />
            <div className="sheet-heading">Chapters</div>
            <div className="chapter-rows">
              {sibs.map((item) => (
                <Link key={item.id} className={"row" + (item.id === ch.id ? " cur" : "")}
                  href={"/read/" + item.id} aria-current={item.id === ch.id ? "page" : undefined}
                  onClick={() => setChapterListOpen(false)}>
                  <i>{item.chapter_number}</i>{item.title || "Chapter " + item.chapter_number}
                </Link>
              ))}
              {sibs.length === 0 && <p className="row">No chapters available.</p>}
            </div>
          </section>
        </>
      )}

      {panel && (
        <>
          <button type="button" className="reader-settings-scrim" aria-label="Close reading settings" onClick={() => setPanel(false)} />
          <section className="reader-settings" id="reader-settings" role="dialog" aria-modal="true" aria-labelledby="reader-settings-title">
            <div className="reader-settings-head">
              <div>
                <span className="reader-setting-eyebrow">YOUR READING EXPERIENCE</span>
                <h2 id="reader-settings-title">Reading settings</h2>
              </div>
              <button type="button" className="reader-settings-close" aria-label="Close reading settings" onClick={() => setPanel(false)}>×</button>
            </div>
            {!isComic && (
              <>
                <div className="reader-setting-group" role="group" aria-label="Text size">
                  <span className="reader-setting-label">Text size</span>
                  <button type="button" onClick={() => bump(-0.1)} aria-label="Smaller text">A−</button>
                  <span className="reader-setting-value">{Math.round(size * 100)}%</span>
                  <button type="button" onClick={() => bump(0.1)} aria-label="Larger text">A+</button>
                </div>
                <div className="reader-setting-group" role="group" aria-label="Line spacing">
                  <span className="reader-setting-label">Line spacing</span>
                  <button type="button" aria-pressed={lineSpacing === 1.5} onClick={() => setLineSpacingTo(1.5)}>Compact</button>
                  <button type="button" aria-pressed={lineSpacing === 1.75} onClick={() => setLineSpacingTo(1.75)}>Comfortable</button>
                  <button type="button" aria-pressed={lineSpacing === 2} onClick={() => setLineSpacingTo(2)}>Relaxed</button>
                </div>
              </>
            )}
            <div className="reader-setting-group" role="group" aria-label="Colour theme">
              <span className="reader-setting-label">Theme</span>
              <button type="button" aria-pressed={theme === "light"} onClick={() => setThemeTo("light")}>Light</button>
              <button type="button" aria-pressed={theme === "dark"} onClick={() => setThemeTo("dark")}>Dark</button>
            </div>
          </section>
        </>
      )}

      {ch.status !== "published" && <p className="reader-notice">Draft preview. Readers cannot see this chapter yet, and your progress is not saved.</p>}
      {msg && <p className="reader-notice" role="alert">{msg}</p>}

      <article id="text" onClick={() => {
        const hide = !barsHidden;
        setBarsHidden(hide);
      }} style={{ "--fs": (size * 19) + "px", lineHeight: lineSpacing }}>
        <div className="kicker">CHAPTER {ch.chapter_number}</div>
        <h1>{ch.title || "Chapter " + ch.chapter_number}</h1>
        {isComic ? (
          <div className="comic-pages">
            {pages.length === 0 && <p>{pagesLoaded ? "This chapter has no pages yet." : "Loading pages…"}</p>}
            {pages.map((page, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={page.id} src={page.image_url} alt={page.alt || "Page " + page.page_number}
                loading={i === 0 ? "eager" : "lazy"} decoding="async" />
            ))}
          </div>
        ) : (
          <PassageComments chapterId={ch.id} authorId={book.author_id}>
            <div className="passage-reader-content">
              {!chapterHtml && paragraphs.length === 0 && <p>This chapter has no text yet.</p>}
              {chapterHtml ? <div className="reader-formatted" dangerouslySetInnerHTML={{ __html: cleanRichHtml(chapterHtml) }} /> : paragraphs.map((p, n) => <p key={n}>{p}</p>)}
            </div>
          </PassageComments>
        )}
      </article>

      <div className="ce" id="end">
        <main className="ce-content">
          <div className="ce-end-label">End of chapter {ch.chapter_number}</div>

          <nav className="ce-nav" aria-label="Chapter navigation">
            {prev ? (
              <Link className="ce-prev" href={"/read/" + prev.id} aria-label="Previous chapter">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>
              </Link>
            ) : (
              <span className="ce-prev" aria-hidden="true" style={{ opacity: 0.45, cursor: "default" }}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 6l-6 6 6 6"/></svg>
              </span>
            )}
            <Link className="ce-next chapter-end-next" href={next ? "/read/" + next.id : "/book/" + book.id}>
              <span>
                <span className="ce-next-label chapter-end-next-label">{next ? "Next chapter" : "Back to book"}</span>
                <span className="ce-next-title chapter-end-next-title">{next ? next.chapter_number + " · " + ((next.title || "").replace(/^Chapter\s*\d+\s*[:.\-–]\s*/i, "") || "Chapter " + next.chapter_number) : formatBookTitle(book.title)}</span>
              </span>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
            </Link>
          </nav>

          {ch.status === "published" && book.status === "published" && (
            <>
              <div className="ce-actions">
                <div className="ce-action ce-like-wrap">
                  <LikeButton kind="chapter" id={ch.id} count={ch.like_count} authorId={book.author_id} className="ce-like-button" />
                </div>
                <button type="button" className="ce-action" aria-label="Comments" onClick={() => document.getElementById("comments")?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>
                  {commentCount === null ? "…" : commentCount}
                </button>
                <button type="button" className="ce-action" onClick={shareChapter}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6"/></svg>
                  Share
                </button>
              </div>

              <section className="ce-sparks" aria-label="Support the author">
                <TipAuthor authorName={authorProfile?.name || "the author"} authorId={book.author_id} authorAvatar={authorProfile?.avatar_url || null} bookId={book.id} compact />
              </section>

              <section className="ce-comments" aria-label="Comments">
                <Comments chapterId={ch.id} authorId={book.author_id} onCountChange={setCommentCount} compact />
              </section>
            </>
          )}
        </main>
      </div>

      <nav className={"bottom" + (barsHidden ? " hide" : "")} id="bottom" aria-label="Chapter navigation">
        {prev ? <Link className="round" href={"/read/" + prev.id} aria-label="Previous chapter">‹</Link> : <span className="round disabled">‹</span>}
        <button type="button" className="mid" id="openCh" onClick={() => setChapterListOpen(true)}>Chapters · {ch.chapter_number}/{total || ch.chapter_number}</button>
        {next ? <Link className="round go" href={"/read/" + next.id} aria-label="Next chapter">›</Link> : <Link className="round go" href={"/book/" + book.id} aria-label="Back to book">›</Link>}
      </nav>
    </div>
  );
}
