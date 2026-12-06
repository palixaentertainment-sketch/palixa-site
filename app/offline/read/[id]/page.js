'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { getOfflineChapter } from '@/lib/offlineChapters';
import { cleanRichHtml, richTextToDisplayHtml } from '@/lib/richText';

export default function OfflineReaderPage() {
  const { id } = useParams();
  const { user, loading } = useAuth();
  const [chapter, setChapter] = useState(undefined);
  const [theme, setTheme] = useState('light');
  const [imageUrls, setImageUrls] = useState([]);

  useEffect(() => {
    setTheme(localStorage.getItem('palixa-rtheme') === 'dark' ? 'dark' : 'light');
    let active = true;
    getOfflineChapter(String(id)).then((saved) => {
      if (!active) return;
      if (saved?.user_id && saved.user_id !== user?.id) {
        setChapter(null);
        return;
      }
      setChapter(saved || null);
    }).catch(() => {
      if (active) setChapter(null);
    });
    return () => { active = false; };
  }, [id, user]);

  const chapterHtml = useMemo(() => {
    if (!chapter || chapter.book_type === 'comic') return '';
    return cleanRichHtml(richTextToDisplayHtml(chapter.content || ''));
  }, [chapter]);

  useEffect(() => {
    if (!chapter || chapter.book_type !== 'comic') return undefined;
    const urls = (chapter.pages || []).map((page) => page.image_blob instanceof Blob
      ? URL.createObjectURL(page.image_blob)
      : page.image_url);
    setImageUrls(urls);
    return () => urls.forEach((url) => {
      if (typeof url === 'string' && url.startsWith('blob:')) URL.revokeObjectURL(url);
    });
  }, [chapter]);

  if (loading) return <main className="page wrap"><p className="muted">Opening your downloaded chapter…</p></main>;
  if (chapter === undefined) return <main className="page wrap"><p className="muted">Opening your downloaded chapter…</p></main>;
  if (!chapter) return (
    <main className="page wrap stack">
      <h1 className="h1">Chapter not available offline</h1>
      <p className="muted">This chapter is not saved on this device. Connect to the internet and download it from the chapter reader.</p>
      <Link className="btn" href="/offline">Back to Downloaded Chapters</Link>
    </main>
  );

  const paragraphs = (chapter.content || '').replace(/\r\n?/g, '\n').split(/\n+/).map((p) => p.trim()).filter(Boolean);
  return (
    <main className="page wrap offline-reader-page" data-theme={theme}>
      <div className="row between">
        <Link href="/offline" className="linkbtn">← Downloaded Chapters</Link>
        <button type="button" className="btn ghost small" onClick={() => {
          const next = theme === 'dark' ? 'light' : 'dark';
          setTheme(next);
          localStorage.setItem('palixa-rtheme', next);
        }}>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
      </div>
      <section className="stack" style={{ gap: '.35rem' }}>
        <p className="mono">OFFLINE READING</p>
        <p className="fine">{chapter.book_title || 'Palixia story'}{chapter.author_name ? ' · ' + chapter.author_name : ''}</p>
        <h1 className="h1">{chapter.title || 'Chapter ' + chapter.chapter_number}</h1>
        <p className="fine">Chapter {chapter.chapter_number}</p>
      </section>
      {chapter.book_type === 'comic' ? (
        <div className="comic-pages">
          {(chapter.pages || []).map((page, index) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={page.id || page.page_number} src={imageUrls[index] || page.image_url} alt={page.alt || 'Page ' + page.page_number} />
          ))}
          {(!chapter.pages || chapter.pages.length === 0) && <p className="muted">No comic pages were saved with this chapter.</p>}
        </div>
      ) : (
        <article className="offline-reader" data-theme={theme}>
          {chapterHtml ? <div className="rformatted" dangerouslySetInnerHTML={{ __html: chapterHtml }} /> : paragraphs.map((p, i) => <p key={i}>{p}</p>)}
          {!chapterHtml && paragraphs.length === 0 && <p>This chapter has no text.</p>}
        </article>
      )}
      <p className="fine">You are reading a saved copy on this device. Your online reading progress is not changed by opening this offline copy.</p>
      <style jsx>{`
        .offline-reader-page { display:grid; gap:1.25rem; }
        .offline-reader { max-width:44rem; margin:0 auto; width:100%; padding:clamp(1rem,4vw,2rem); border:1px solid var(--line); border-radius:12px; background:var(--surface); color:var(--fg); font-family:var(--read); font-size:1.08rem; line-height:1.9; }
        .offline-reader[data-theme="dark"] { background:#171321; color:#f2edf9; border-color:#393044; }
        .offline-reader p { margin:0 0 1.25rem; white-space:pre-wrap; }
        .comic-pages { display:grid; gap:.5rem; justify-items:center; }
        .comic-pages img { display:block; width:100%; max-width:44rem; height:auto; object-fit:contain; }
      `}</style>
    </main>
  );
}
