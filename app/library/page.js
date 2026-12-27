'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import Guard from '@/components/Guard';
import Cover from '@/components/Cover';
import Empty from '@/components/Empty';
import { formatBookTitle } from '@/lib/format';

const TABS = [['reading', 'Reading Now'], ['want', 'Want to Read'], ['finished', 'Finished']];

function cardFields(b) {
  return {
    id: b.id,
    title: b.title,
    cover_url: b.cover_url,
    book_type: b.book_type,
    is_sample: b.is_sample,
    author_name: b.profiles ? b.profiles.name : '',
  };
}


function ShelfPicker({ bookId, shelf, onChange, disabled }) {
  return (
    <label className="stack" style={{ gap: '0.25rem', maxWidth: '13rem' }}>
      <span className="fine">Move to shelf</span>
      <select
        aria-label="Move book to shelf"
        value={shelf}
        disabled={disabled}
        onChange={(event) => onChange(bookId, event.target.value)}
        style={{
          width: '100%',
          minHeight: '44px',
          padding: '0.5rem 0.65rem',
          border: '1px solid var(--line)',
          borderRadius: '0.6rem',
          background: 'var(--bg)',
          color: 'var(--fg)',
          font: 'inherit',
          fontSize: '0.85rem',
        }}
      >
        <option value="want">Want to Read</option>
        <option value="reading">Reading Now</option>
        <option value="finished">Finished</option>
      </select>
    </label>
  );
}

function getStreakStats(activity) {
  const dates = [...new Set((activity || []).map((row) => row.activity_date).filter(Boolean))].sort();
  const active = new Set(dates);
  const today = new Date().toISOString().slice(0, 10);
  const shiftDate = (value, days) => {
    const date = new Date(value + 'T00:00:00Z');
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };

  // A streak remains alive through today or yesterday; after that it resets to zero.
  let current = 0;
  let cursor = active.has(today) ? today : shiftDate(today, -1);
  if (active.has(cursor)) {
    while (active.has(cursor)) {
      current += 1;
      cursor = shiftDate(cursor, -1);
    }
  }

  let longest = 0;
  let run = 0;
  let previous = null;
  dates.forEach((date) => {
    run = previous && shiftDate(previous, 1) === date ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = date;
  });

  const week = Array.from({ length: 7 }, (_, index) => {
    const date = shiftDate(today, index - 6);
    return {
      date,
      active: active.has(date),
      label: new Date(date + 'T00:00:00Z').toLocaleDateString(undefined, { weekday: 'short', timeZone: 'UTC' }),
      day: date.slice(8, 10),
    };
  });

  return { current, longest, week };
}

function Shelf() {
  const { user } = useAuth();
  const [tab, setTab] = useState('reading');
  const [reading, setReading] = useState(null);
  const [saved, setSaved] = useState(null);
  const [failed, setFailed] = useState(false);
  const [journey, setJourney] = useState(null);
  const [moving, setMoving] = useState(null);
  const [msg, setMsg] = useState('');
  const [statsOpen, setStatsOpen] = useState(false);
  const [picked, setPicked] = useState(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        // Fetch progress and saved-book rows separately from book/author details.
        // Deep nested Supabase joins can fail when relationship metadata is stale.
        const [pr, sv] = await Promise.all([
          supabase.from('reading_progress')
            .select('book_id,chapter_id,progress,updated_at')
            .eq('user_id', user.id)
            .order('updated_at', { ascending: false }),
          supabase.from('bookmarks')
            .select('id,book_id,created_at,shelf')
            .eq('user_id', user.id)
            .is('chapter_id', null)
            .order('created_at', { ascending: false }),
        ]);

        if (pr.error) throw new Error('Reading progress: ' + pr.error.message);
        if (sv.error) throw new Error('Saved books: ' + sv.error.message);

        const progressRows = pr.data || [];
        const savedRows = sv.data || [];
        const ids = [...new Set([...progressRows, ...savedRows].map((r) => r.book_id).filter(Boolean))];
        let books = [];
        if (ids.length) {
          const br = await supabase.from('books')
            .select('id,title,cover_url,book_type,is_sample,status,author_id')
            .in('id', ids);
          if (br.error) throw new Error('Book details: ' + br.error.message);
          books = br.data || [];
        }

        const authorIds = [...new Set(books.map((b) => b.author_id).filter(Boolean))];
        let profiles = [];
        if (authorIds.length) {
          const ar = await supabase.from('profiles').select('id,name').in('id', authorIds);
          if (ar.error) throw new Error('Author details: ' + ar.error.message);
          profiles = ar.data || [];
        }

        const authorById = Object.fromEntries(profiles.map((p) => [p.id, p]));
        const bookById = Object.fromEntries(books.map((b) => [
          b.id,
          { ...b, profiles: authorById[b.author_id] ? { name: authorById[b.author_id].name } : null },
        ]));
        const visible = (row) => {
          const book = bookById[row.book_id];
          return book && book.status === 'published' ? { ...row, books: book } : null;
        };

        if (!cancelled) {
          setReading(progressRows.map(visible).filter(Boolean));
          setSaved(savedRows.map(visible).filter(Boolean));
          setFailed(false);
        }
      } catch (error) {
        console.error('[Palixia library] Could not load library:', error);
        if (!cancelled) {
          setFailed(true);
          setReading([]);
          setSaved([]);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setJourney(null);
    (async () => {
      try {
        const [activityResult, followsResult] = await Promise.all([
          supabase.from('reading_activity')
            .select('book_id,chapter_id,activity_date')
            .eq('user_id', user.id)
            .order('activity_date', { ascending: false }),
          supabase.from('follows')
            .select('author_id')
            .eq('user_id', user.id),
        ]);
        if (activityResult.error) throw activityResult.error;
        if (followsResult.error) throw followsResult.error;

        const followedIds = [...new Set((followsResult.data || []).map((row) => row.author_id).filter(Boolean))];
        let authors = [];
        if (followedIds.length) {
          const profileResult = await supabase.from('profiles')
            .select('id,name,username')
            .in('id', followedIds);
          if (profileResult.error) throw profileResult.error;
          authors = profileResult.data || [];
        }

        if (!cancelled) {
          setJourney({
            activity: activityResult.data || [],
            authors,
            monthStart: new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString().slice(0, 10),
            failed: false,
          });
        }
      } catch (error) {
        console.error('[Palixia Reading Journey] Could not load stats:', error);
        if (!cancelled) setJourney({ activity: [], authors: [], failed: true });
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  const shelfByBook = Object.fromEntries((saved || []).map((row) => [row.book_id, row.shelf || 'want']));
  const current = reading ? (() => {
    const rows = new Map();
    reading.forEach((row) => {
      const shelf = shelfByBook[row.book_id];
      if (shelf ? shelf === 'reading' : row.progress < 100) rows.set(row.book_id, row);
    });
    (saved || []).filter((row) => (row.shelf || 'want') === 'reading').forEach((row) => {
      if (!rows.has(row.book_id)) rows.set(row.book_id, {
        ...row,
        progress: 0,
        chapter_id: null,
        updated_at: row.created_at,
      });
    });
    return Array.from(rows.values());
  })() : null;
  const wantToRead = saved ? saved.filter((row) => (row.shelf || 'want') === 'want') : null;
  const finished = reading && saved ? (() => {
    const rows = new Map();
    saved.filter((row) => row.shelf === 'finished').forEach((row) => rows.set(row.book_id, row));
    reading.filter((row) => row.progress >= 100 && !shelfByBook[row.book_id]).forEach((row) => rows.set(row.book_id, row));
    return Array.from(rows.values());
  })() : null;
  const completed = reading ? reading.filter((r) => r.progress >= 100) : [];
  const activity = journey ? journey.activity : [];
  const monthActivity = journey && journey.monthStart
    ? activity.filter((row) => row.activity_date >= journey.monthStart)
    : [];
  const uniqueChapters = new Set(activity.map((row) => row.chapter_id)).size;
  const monthBooks = new Set(monthActivity.map((row) => row.book_id)).size;
  const streak = getStreakStats(activity);

  async function moveBook(bookId, nextShelf) {
    if (!user || moving === bookId) return;
    setMoving(bookId);
    setMsg('');
    const existing = (saved || []).find((row) => row.book_id === bookId);
    let result;
    if (existing) {
      result = await supabase.from('bookmarks')
        .update({ shelf: nextShelf })
        .eq('id', existing.id)
        .eq('user_id', user.id)
        .select('id,book_id,created_at,shelf')
        .single();
    } else {
      result = await supabase.from('bookmarks')
        .insert({ user_id: user.id, book_id: bookId, chapter_id: null, shelf: nextShelf })
        .select('id,book_id,created_at,shelf')
        .single();
    }
    if (result.error) {
      setMsg('We could not update that shelf. Please try again.');
    } else {
      const bookDetails = (saved || []).find((row) => row.book_id === bookId)?.books
        || (reading || []).find((row) => row.book_id === bookId)?.books;
      setSaved((previous) => {
        const rows = previous || [];
        const withoutBook = rows.filter((row) => row.book_id !== bookId);
        return [{ ...result.data, books: bookDetails }, ...withoutBook];
      });
      setMsg('Moved to ' + (nextShelf === 'want' ? 'Want to Read' : nextShelf === 'reading' ? 'Reading Now' : 'Finished') + '.');
    }
    setMoving(null);
  }


  function renderBookRow(row, featured, shelfName) {
    const book = row.books;
    const progress = Math.max(0, Math.min(100, Number(row.progress || 0)));
    const href = shelfName === 'reading' && row.chapter_id ? '/read/' + row.chapter_id : '/book/' + row.book_id;
    return (
      <article className={'px-row' + (featured ? ' px-feature' : '')} key={row.book_id}>
        <Link className="px-book-link" href={href} aria-label={(featured ? 'Continue reading ' : 'Open ') + book.title}>
          <span className="px-cover"><Cover b={cardFields(book)} /></span>
          <span className="px-info">
            <b>{formatBookTitle(book.title)}</b>
            <span>{book.profiles ? book.profiles.name : ''}{' · '}{progress ? progress + '% read' : 'Not started'}</span>
            <span className="px-bar" aria-label={progress + '% read'}><i style={{ width: progress + '%' }} /></span>
            {featured && <span className="px-go">Continue reading →</span>}
          </span>
        </Link>
        <button type="button" className="px-more" aria-label={'More options for ' + book.title} onClick={() => { setPicked({ ...row, shelf: shelfName }); menuRef.current?.showModal(); }}>⋮</button>
      </article>
    );
  }

  return (
    <>
      <section className="px-lib">
        <div className="px-head">
          <h1>Your library</h1>
          <button type="button" className="px-stats" aria-label="Reading journey and history" title="Reading journey and history" onClick={() => { setTab('journey'); setStatsOpen(true); }}>📊</button>
        </div>
        <div className="px-tabs" role="tablist" aria-label="Your reading shelves">
          {TABS.map(([v, label]) => (
            <button key={v} type="button" role="tab" aria-selected={tab === v} className={tab === v ? 'on' : ''} onClick={() => setTab(v)}>{label}</button>
          ))}
        </div>
      {failed && <p className="notice">We could not load your library. Please refresh the page. If the problem continues, the library database request needs checking.</p>}
      {msg && <p className="notice" role="status">{msg}</p>}
      {(reading === null || saved === null) && <p className="muted">Loading...</p>}

      {tab === 'reading' && current && (
        current.length === 0 ? (
          <p className="px-empty">Books you start reading will appear here. <Link href="/discover">Discover stories</Link></p>
        ) : (
          <>
            <div id="pxFeature">{current[0] && renderBookRow(current[0], true, 'reading')}</div>
            <div id="pxList">{current.slice(1).map((row) => renderBookRow(row, false, 'reading'))}</div>
          </>
        )
      )}
      {tab === 'want' && wantToRead && (
        wantToRead.length === 0 ? (
          <p className="px-empty">Books you save for later will appear here. <Link href="/discover">Discover stories</Link></p>
        ) : <div id="pxList">{wantToRead.map((row) => renderBookRow(row, false, 'want'))}</div>
      )}
      {tab === 'finished' && finished && (
        finished.length === 0 ? (
          <p className="px-empty">Books you finish will appear here. <Link href="/discover">Discover stories</Link></p>
        ) : <div id="pxList">{finished.map((row) => renderBookRow(row, false, 'finished'))}</div>
      )}
      {statsOpen && (
        <div className="px-stats-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setStatsOpen(false); }}>
          <section className="px-stats-panel" role="dialog" aria-modal="true" aria-labelledby="pxStatsTitle">
            <div className="px-stats-panel-head">
              <h2 id="pxStatsTitle">Reading journey and history</h2>
              <button type="button" aria-label="Close reading history" onClick={() => setStatsOpen(false)}>×</button>
            </div>
            <div className="px-stats-switch">
              <button type="button" className={tab === 'journey' ? 'on' : ''} onClick={() => setTab('journey')}>Reading Journey</button>
              <button type="button" className={tab === 'history' ? 'on' : ''} onClick={() => setTab('history')}>Reading History</button>
            </div>
      {tab === 'journey' && (
        <section className="stack" style={{ gap: '1rem' }}>
          <p className="muted">Your reading stats are private. Only you can see this page.</p>
          {journey && journey.failed ? (
            <div className="notice">
              Reading Journey needs its database setup before your activity can appear. Your other Library tabs will keep working normally.
            </div>
          ) : journey === null || reading === null ? (
            <p className="muted">Loading your Reading Journey...</p>
          ) : (
            <>
              <div className="stack" style={{ gap: '0.75rem' }}>
                <h2 className="h2">Your reading streak 🔥</h2>
                <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '0.75rem' }}>
                  <div className="bcard" style={{ padding: '1rem', minWidth: 0 }}>
                    <p className="fine" style={{ margin: 0 }}>Current streak</p>
                    <p style={{ fontSize: '1.8rem', fontWeight: 700, margin: '0.35rem 0 0' }}>{streak.current} {streak.current === 1 ? 'day' : 'days'} 🔥</p>
                  </div>
                  <div className="bcard" style={{ padding: '1rem', minWidth: 0 }}>
                    <p className="fine" style={{ margin: 0 }}>Longest streak</p>
                    <p style={{ fontSize: '1.8rem', fontWeight: 700, margin: '0.35rem 0 0' }}>{streak.longest} {streak.longest === 1 ? 'day' : 'days'}</p>
                  </div>
                </div>
                <p className="fine">Read at least one chapter a day to keep your streak going.</p>
                <div className="grid" style={{ gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '0.45rem' }} aria-label="Reading activity for the last seven days">
                  {streak.week.map((day) => (
                    <div key={day.date} className="bcard" style={{ padding: '0.55rem 0.2rem', minWidth: 0, textAlign: 'center', background: day.active ? 'var(--soft)' : 'var(--bg)', borderColor: day.active ? 'var(--lav)' : 'var(--line)' }}>
                      <span className="fine" style={{ display: 'block', fontSize: '0.7rem' }}>{day.label}</span>
                      <strong style={{ display: 'block', marginTop: '0.15rem' }}>{day.day}</strong>
                      <span aria-label={day.active ? 'Read on this day' : 'No reading recorded'}>{day.active ? '🔥' : '·'}</span>
                    </div>
                  ))}
                </div>
              </div>

              <h2 className="h2">Your reading at a glance</h2>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '0.75rem' }}>
                {[
                  ['Books completed', completed.length],
                  ['Chapters opened', uniqueChapters],
                  ['Authors followed', journey.authors.length],
                  ['Books this month', monthBooks],
                ].map(([label, value]) => (
                  <div key={label} className="bcard" style={{ padding: '1rem', minWidth: 0 }}>
                    <p className="fine" style={{ margin: 0 }}>{label}</p>
                    <p style={{ fontSize: '1.8rem', fontWeight: 700, margin: '0.35rem 0 0' }}>{value}</p>
                  </div>
                ))}
              </div>

              <div className="stack" style={{ gap: '0.5rem' }}>
                <h2 className="h2">This month</h2>
                <div className="notice">
                  {monthActivity.length === 0
                    ? 'Your next reading session will start your monthly recap.'
                    : `You opened ${new Set(monthActivity.map((row) => row.chapter_id)).size} chapters across ${monthBooks} ${monthBooks === 1 ? 'book' : 'books'} this month.`}
                  {' '}{new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}.
                </div>
              </div>

              <div className="stack" style={{ gap: '0.5rem' }}>
                <h2 className="h2">Reading milestones</h2>
                <div className="stack" style={{ gap: '0.5rem' }}>
                  {[
                    [completed.length >= 1, 'First book completed', 'Finish your first book to unlock this milestone.'],
                    [completed.length >= 5, 'Five books completed', 'Keep reading to reach five completed books.'],
                    [uniqueChapters >= 10, 'Ten chapters explored', 'Open ten different chapters to unlock this milestone.'],
                  ].map(([unlocked, title, hint]) => (
                    <div key={title} className="notice" style={{ opacity: unlocked ? 1 : 0.75 }}>
                      <strong>{unlocked ? '✓ ' : '○ '}{title}</strong>
                      {!unlocked && <p className="fine" style={{ margin: '0.25rem 0 0' }}>{hint}</p>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="stack" style={{ gap: '0.5rem' }}>
                <h2 className="h2">Authors you follow</h2>
                {journey.authors.length === 0 ? (
                  <p className="muted">Follow authors whose stories you want to keep up with. They’ll appear here.</p>
                ) : (
                  <div className="chips">
                    {journey.authors.map((author) => (
                      <Link key={author.id} className="chip" href={'/author/' + author.username}>{author.name}</Link>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {tab === 'history' && reading && (
        reading.length === 0 ? (
          <Empty title="Nothing here yet." text="Books you open will show up in your reading history." href="/discover" cta="Discover Stories" />
        ) : (
          <ol className="chap">
            {reading.map((r) => (
              <li key={r.book_id}>
                <Link href={'/book/' + r.book_id} style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
                  <span>{formatBookTitle(r.books.title)}</span>
                  <span className="fine">{new Date(r.updated_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                </Link>
              </li>
            ))}
          </ol>
        )
      )}
          </section>
        </div>
      )}
      <dialog className="px-menu" ref={menuRef} onClose={() => setPicked(null)}>
        <form method="dialog">
          <h2>{picked?.books?.title || 'Move book'}</h2>
          <button type="button" disabled={moving === picked?.book_id || picked?.shelf === 'reading'} onClick={() => { moveBook(picked.book_id, 'reading'); menuRef.current?.close(); }}>Move to Reading Now</button>
          <button type="button" disabled={moving === picked?.book_id || picked?.shelf === 'want'} onClick={() => { moveBook(picked.book_id, 'want'); menuRef.current?.close(); }}>Move to Want to Read</button>
          <button type="button" disabled={moving === picked?.book_id || picked?.shelf === 'finished'} onClick={() => { moveBook(picked.book_id, 'finished'); menuRef.current?.close(); }}>Move to Finished</button>
          <button value="cancel">Cancel</button>
        </form>
      </dialog>
    </section>
    </>
          )}
        </section>
      )}

      {tab === 'history' && reading && (
        reading.length === 0 ? (
          <Empty title="Nothing here yet." text="Books you open will show up in your reading history." href="/discover" cta="Discover Stories" />
        ) : (
          <ol className="chap">
            {reading.map((r) => (
              <li key={r.book_id}>
                <Link href={'/book/' + r.book_id} style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}>
                  <span>{formatBookTitle(r.books.title)}</span>
                  <span className="fine">{new Date(r.updated_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                </Link>
              </li>
            ))}
          </ol>
        )
      )}
    </>
  );
}

export default function Library() {
  return <Guard><Shelf /></Guard>;
}
