'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import Guard from '@/components/Guard';

const SHELVES = [
  ['reading', 'Reading Now'],
  ['want', 'Want to Read'],
  ['finished', 'Finished'],
];

function ShelfPage() {
  const { user } = useAuth();
  const [shelf, setShelf] = useState('reading');
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState(null);
  const [saving, setSaving] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [activity, setActivity] = useState([]);
  const [journeyError, setJourneyError] = useState(false);
  const menuRef = useRef(null);

  async function loadLibrary() {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [shelfResult, progressResult, bookmarkResult] = await Promise.all([
        supabase.from('reader_book_shelves').select('book_id,shelf,updated_at').eq('user_id', user.id).order('updated_at', { ascending: false }),
        supabase.from('reading_progress').select('book_id,chapter_id,progress,updated_at').eq('user_id', user.id).order('updated_at', { ascending: false }),
        supabase.from('bookmarks').select('book_id,created_at').eq('user_id', user.id).is('chapter_id', null).order('created_at', { ascending: false }),
      ]);
      if (shelfResult.error) throw new Error('Your reading shelves need the latest database update. Please contact Palixia support if this continues.');
      if (progressResult.error) throw progressResult.error;
      if (bookmarkResult.error) throw bookmarkResult.error;

      const shelfRows = shelfResult.data || [];
      const progressRows = progressResult.data || [];
      const bookmarkRows = bookmarkResult.data || [];
      const shelfByBook = Object.fromEntries(shelfRows.map((row) => [row.book_id, row]));
      const progressByBook = Object.fromEntries(progressRows.map((row) => [row.book_id, row]));
      const ids = [...new Set([
        ...shelfRows.map((row) => row.book_id),
        ...progressRows.map((row) => row.book_id),
        ...bookmarkRows.map((row) => row.book_id),
      ].filter(Boolean))];

      let records = [];
      if (ids.length) {
        const bookResult = await supabase.from('books')
          .select('id,title,cover_url,book_type,status,author_id')
          .in('id', ids);
        if (bookResult.error) throw bookResult.error;
        const bookRows = bookResult.data || [];
        const authorIds = [...new Set(bookRows.map((book) => book.author_id).filter(Boolean))];
        let profiles = [];
        if (authorIds.length) {
          const profileResult = await supabase.from('profiles').select('id,name').in('id', authorIds);
          if (profileResult.error) throw profileResult.error;
          profiles = profileResult.data || [];
        }
        const authors = Object.fromEntries(profiles.map((profile) => [profile.id, profile.name]));
        records = bookRows.filter((book) => book.status === 'published').map((book) => {
          const progress = progressByBook[book.id] || null;
          const saved = bookmarkRows.some((row) => row.book_id === book.id);
          const assigned = shelfByBook[book.id];
          const status = assigned?.shelf || (progress ? (progress.progress >= 100 ? 'finished' : 'reading') : (saved ? 'want' : null));
          return {
            ...book,
            author: authors[book.author_id] || '',
            progress: Math.max(0, Math.min(100, Number(progress?.progress || 0))),
            chapterId: progress?.chapter_id || null,
            updatedAt: assigned?.updated_at || progress?.updated_at || null,
            shelf: status,
          };
        }).filter((book) => book.shelf);
      }
      setBooks(records);
    } catch (err) {
      console.error('[Palixia library] Could not load library:', err);
      setError(err.message || 'We could not load your library. Please try again.');
      setBooks([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadLibrary(); }, [user]);

  useEffect(() => {
    if (!user || !statsOpen) return;
    let cancelled = false;
    (async () => {
      const result = await supabase.from('reading_activity')
        .select('book_id,chapter_id,activity_date')
        .eq('user_id', user.id)
        .order('activity_date', { ascending: false });
      if (cancelled) return;
      if (result.error) {
        setJourneyError(true);
        setActivity([]);
        return;
      }
      const rows = result.data || [];
      const bookIds = [...new Set(rows.map((row) => row.book_id).filter(Boolean))];
      const chapterIds = [...new Set(rows.map((row) => row.chapter_id).filter(Boolean))];
      const [bookResult, chapterResult] = await Promise.all([
        bookIds.length ? supabase.from('books').select('id,title').in('id', bookIds) : Promise.resolve({ data: [], error: null }),
        chapterIds.length ? supabase.from('chapters').select('id,chapter_number,title').in('id', chapterIds) : Promise.resolve({ data: [], error: null }),
      ]);
      if (cancelled) return;
      setJourneyError(Boolean(bookResult.error || chapterResult.error));
      const bookTitles = Object.fromEntries((bookResult.data || []).map((book) => [book.id, book.title]));
      const chapterTitles = Object.fromEntries((chapterResult.data || []).map((chapter) => [chapter.id, 'Chapter ' + chapter.chapter_number + ' — ' + chapter.title]));
      setActivity(rows.map((row) => ({
        ...row,
        bookTitle: bookTitles[row.book_id] || 'Book',
        chapterTitle: chapterTitles[row.chapter_id] || '',
      })));
    })();
    return () => { cancelled = true; };
  }, [user, statsOpen]);

  const visible = useMemo(() => books.filter((book) => book.shelf === shelf), [books, shelf]);
  const featured = shelf === 'reading' ? visible[0] : null;
  const list = featured ? visible.slice(1) : visible;
  const completedCount = books.filter((book) => book.shelf === 'finished').length;
  const activeDays = new Set(activity.map((row) => row.activity_date)).size;
  const chapterCount = new Set(activity.map((row) => row.chapter_id)).size;

  function openMoveMenu(book) {
    setPicked(book);
    if (menuRef.current && !menuRef.current.open) menuRef.current.showModal();
  }

  async function moveBook(nextShelf) {
    if (!picked || !nextShelf || nextShelf === picked.shelf || saving) return;
    setSaving(true);
    setError('');
    try {
      const { error: shelfError } = await supabase.from('reader_book_shelves').upsert({
        user_id: user.id,
        book_id: picked.id,
        shelf: nextShelf,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,book_id' });
      if (shelfError) throw shelfError;

      if (nextShelf === 'want') {
        const { data: existingBookmark, error: lookupError } = await supabase.from('bookmarks')
          .select('id').eq('user_id', user.id).eq('book_id', picked.id).is('chapter_id', null).maybeSingle();
        if (lookupError) throw lookupError;
        if (!existingBookmark) {
          const { error: bookmarkError } = await supabase.from('bookmarks').insert({
            user_id: user.id, book_id: picked.id, chapter_id: null,
          });
          if (bookmarkError) throw bookmarkError;
        }
      } else {
        const { error: bookmarkError } = await supabase.from('bookmarks')
          .delete().eq('user_id', user.id).eq('book_id', picked.id).is('chapter_id', null);
        if (bookmarkError) console.warn('[Palixia library] Could not remove saved-book bookmark:', bookmarkError);
      }

      setBooks((current) => current.map((book) => book.id === picked.id ? { ...book, shelf: nextShelf } : book));
    } catch (err) {
      console.error('[Palixia library] Could not move book:', err);
      setError('We could not move this book. Please try again.');
    } finally {
      setSaving(false);
      setPicked(null);
      if (menuRef.current?.open) menuRef.current.close();
    }
  }

  function bookRow(book, isFeatured = false) {
    const destination = book.chapterId && book.shelf === 'reading'
      ? '/read/' + book.chapterId
      : '/book/' + book.id;
    return (
      <article className={'px-row' + (isFeatured ? ' px-feature' : '')} key={book.id}>
        <Link className="px-book-link" href={destination} aria-label={(isFeatured ? 'Continue reading ' : 'Open ') + book.title}>
          {book.cover_url
            ? <img src={book.cover_url} alt={'Cover of ' + book.title} />
            : <span className="px-cover-placeholder" aria-hidden="true">P</span>}
          <span className="px-info">
            <b>{book.title}</b>
            <span>{book.author}{' · '}{book.progress ? book.progress + '% read' : 'Not started'}</span>
            <span className="px-bar" aria-label={book.progress + '% read'}><i style={{ width: book.progress + '%' }} /></span>
            {isFeatured && <span className="px-go">Continue reading →</span>}
          </span>
        </Link>
        <button type="button" className="px-more" aria-label={'More options for ' + book.title} onClick={() => openMoveMenu(book)}>⋮</button>
      </article>
    );
  }

  return (
    <section className="px-lib">
      <div className="px-head">
        <h1>Your library</h1>
        <button type="button" className="px-stats" aria-label="Reading journey and history" title="Reading journey and history" onClick={() => setStatsOpen(true)}>📊</button>
      </div>

      <div className="px-tabs" role="tablist" aria-label="Your reading shelves">
        {SHELVES.map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={shelf === value} className={shelf === value ? 'on' : ''} onClick={() => setShelf(value)}>{label}</button>
        ))}
      </div>

      {error && <p className="px-error" role="alert">{error}</p>}
      {loading ? <p className="px-empty">Loading your library...</p> : (
        <>
          <div id="pxFeature">{featured && bookRow(featured, true)}</div>
          <div id="pxList">
            {list.map((book) => bookRow(book))}
            {!visible.length && <p className="px-empty">{shelf === 'reading' ? 'Books you start reading will appear here.' : shelf === 'want' ? 'Books you save for later will appear here.' : 'Books you finish will appear here.'}{' '}<Link href="/discover">Discover stories</Link></p>}
          </div>
        </>
      )}

      <dialog className="px-menu" ref={menuRef} onClose={() => setPicked(null)}>
        <form method="dialog">
          <h2>{picked?.title || 'Move book'}</h2>
          <button type="button" disabled={saving || picked?.shelf === 'reading'} onClick={() => moveBook('reading')}>Move to Reading Now</button>
          <button type="button" disabled={saving || picked?.shelf === 'want'} onClick={() => moveBook('want')}>Move to Want to Read</button>
          <button type="button" disabled={saving || picked?.shelf === 'finished'} onClick={() => moveBook('finished')}>Move to Finished</button>
          <button value="cancel">Cancel</button>
        </form>
      </dialog>

      {statsOpen && (
        <div className="px-stats-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setStatsOpen(false); }}>
          <section className="px-stats-panel" role="dialog" aria-modal="true" aria-labelledby="pxStatsTitle">
            <div className="px-stats-panel-head">
              <h2 id="pxStatsTitle">Reading journey and history</h2>
              <button type="button" aria-label="Close reading history" onClick={() => setStatsOpen(false)}>×</button>
            </div>
            <div className="px-stat-grid">
              <div><span>Books finished</span><strong>{completedCount}</strong></div>
              <div><span>Chapters opened</span><strong>{chapterCount}</strong></div>
              <div><span>Reading days</span><strong>{activeDays}</strong></div>
            </div>
            <h3>Recent reading activity</h3>
            {journeyError ? <p className="px-empty">Reading history is temporarily unavailable.</p> : activity.length ? (
              <ol className="px-history">
                {activity.slice(0, 20).map((item, index) => (
                  <li key={item.chapter_id + '-' + item.activity_date + '-' + index}>
                    <span>{item.activity_date}</span>
                    <span>{item.bookTitle}{item.chapterTitle ? ' · ' + item.chapterTitle : ''}</span>
                  </li>
                ))}
              </ol>
            ) : <p className="px-empty">Your reading activity will appear here as you read.</p>}
          </section>
        </div>
      )}
    </section>
  );
}

export default function Library() {
  return <Guard><ShelfPage /></Guard>;
}
