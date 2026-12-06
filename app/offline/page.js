'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import { getOfflineChapters, removeOfflineChapter } from '@/lib/offlineChapters';

export default function OfflineChaptersPage() {
  const { user, loading } = useAuth();
  const [chapters, setChapters] = useState([]);
  const [online, setOnline] = useState(true);
  const [error, setError] = useState('');
  const [removing, setRemoving] = useState('');

  const refresh = useCallback(async () => {
    try {
      const rows = await getOfflineChapters();
      setChapters(rows.filter((row) => !user || !row.user_id || row.user_id === user.id)
        .sort((a, b) => (a.book_title || '').localeCompare(b.book_title || '') || a.chapter_number - b.chapter_number));
    } catch {
      setError('Offline storage could not be opened on this device.');
    }
  }, [user]);

  useEffect(() => {
    setOnline(navigator.onLine);
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    refresh();
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refresh]);

  async function removeDownload(chapterId) {
    setRemoving(chapterId);
    setError('');
    try {
      await removeOfflineChapter(chapterId);
      await refresh();
    } catch {
      setError('Could not remove this chapter. Please try again.');
    } finally {
      setRemoving('');
    }
  }

  if (loading) return <main className="page wrap"><p className="muted">Loading your downloads…</p></main>;
  if (!user) return <main className="page wrap stack"><h1 className="h1">Downloaded Chapters</h1><p>Log in to access your personal offline downloads.</p><Link className="btn" href="/login?next=%2Foffline">Log in</Link></main>;

  return (
    <main className="page wrap offline-page">
      <div className="stack" style={{ gap: '.5rem' }}>
        <p className="mono">YOUR PERSONAL LIBRARY</p>
        <h1 className="h1">Downloaded Chapters</h1>
        <p className="muted">Read chapters you have saved on this device, even without an internet connection.</p>
        <p className="fine">{online ? '● Connected · You can download more chapters from the reader' : '○ Offline · Your saved chapters are available'}</p>
      </div>

      {error && <p className="notice" role="alert">{error}</p>}

      {chapters.length ? (
        <section className="offline-list" aria-label="Your downloaded chapters">
          {chapters.map((chapter) => (
            <article className="offline-card" key={chapter.id}>
              <div className="offline-cover" aria-hidden="true">P</div>
              <div className="offline-details">
                <p className="fine">{chapter.book_title || 'Palixia story'}</p>
                <h2>{chapter.title || 'Chapter ' + chapter.chapter_number}</h2>
                <p className="fine">Chapter {chapter.chapter_number}{chapter.author_name ? ' · ' + chapter.author_name : ''}</p>
                <div className="row">
                  <Link className="btn small" href={'/offline/read/' + chapter.id}>Read offline</Link>
                  <button type="button" className="btn ghost small" disabled={removing === chapter.id} onClick={() => removeDownload(chapter.id)}>{removing === chapter.id ? 'Removing…' : 'Remove'}</button>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <div className="empty offline-empty">
          <b>No downloaded chapters yet</b>
          <p className="muted">Open a chapter while online and tap Download to save it on this device.</p>
          <Link className="btn" href="/library">Go to your library</Link>
        </div>
      )}

      <p className="fine">Each chapter is saved separately on this device. Downloads do not count as extra reads. Clearing browser data may remove them.</p>
      <style jsx>{`
        .offline-page { display:grid; gap:1.5rem; }
        .offline-list { display:grid; gap:.75rem; }
        .offline-card { display:flex; align-items:center; gap:1rem; padding:.85rem; border:1px solid var(--line); border-radius:12px; background:var(--surface); min-width:0; }
        .offline-cover { flex:0 0 3.5rem; width:3.5rem; aspect-ratio:3/4; border-radius:8px; display:grid; place-items:center; background:linear-gradient(145deg,#30105e,#8c65d8); color:#fff; font-family:var(--display); font-size:1.5rem; font-weight:800; }
        .offline-details { min-width:0; display:grid; gap:.35rem; }
        .offline-details h2 { font-size:1rem; overflow-wrap:anywhere; }
        .offline-empty { border:1px dashed var(--line); border-radius:12px; padding:1.5rem; display:grid; gap:.65rem; justify-items:start; }
      `}</style>
    </main>
  );
}
