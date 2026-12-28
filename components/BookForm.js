'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { friendly } from '@/lib/errors';
import { checkImage, uploadImage } from '@/lib/upload';
import Cover from '@/components/Cover';

// Shared by "Create New Book" and "Edit book". `book` is null when creating.
// Only return a Storage path for this author's own public cover URL.
function getOwnCoverPath(url, userId) {
  if (!url || !userId) return null;
  try {
    const parsed = new URL(url);
    const marker = '/storage/v1/object/public/covers/';
    const index = parsed.pathname.indexOf(marker);
    if (index === -1) return null;
    const path = decodeURIComponent(parsed.pathname.slice(index + marker.length));
    return path.startsWith(userId + '/') && path.length > userId.length + 1 ? path : null;
  } catch {
    return null;
  }
}

export default function BookForm({ userId, book, locked, onSaved }) {
  const [genres, setGenres] = useState([]);
  const [title, setTitle] = useState(book ? book.title : '');
  const [description, setDescription] = useState(book ? book.description || '' : '');
  const [genreId, setGenreId] = useState(book ? book.genre_id || '' : '');
  const [tags, setTags] = useState(book ? (book.tags || []).filter((t) => t !== 'sample').join(', ') : '');
  const [type, setType] = useState(book ? book.book_type : 'text');
  const [storyStatus, setStoryStatus] = useState(book ? (book.story_status || 'ongoing') : 'ongoing');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from('genres').select('*').order('sort').then(({ data }) => setGenres((data || []).filter((genre) => genre.slug !== 'comics')));
  }, []);

  useEffect(() => {
    if (!file) { setPreview(''); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(e) {
    const f = e.target.files[0] || null;
    setErr('');
    if (f) {
      const problem = checkImage(f, 8);
      if (problem) { setErr(problem); e.target.value = ''; setFile(null); return; }
    }
    setFile(f);
  }

  async function save(status) {
    setErr(''); setOk('');
    if (!title.trim()) { setErr('Add a book title.'); return; }
    if (status === 'published' && !description.trim()) { setErr('Add a synopsis before publishing.'); return; }
    setBusy(true);
    let uploadedCoverUrl = null;
    try {
      let cover_url = book ? book.cover_url : null;
      if (file) {
        uploadedCoverUrl = await uploadImage('covers', userId, file);
        cover_url = uploadedCoverUrl;
      }
      const tagList = tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 8);
      const fields = {
        title: title.trim(),
        description: description.trim() || null,
        genre_id: genreId || null,
        tags: tagList,
        cover_url,
        book_type: type,
        story_status: storyStatus,
      };
      if (book) {
        const patch = { ...fields, updated_at: new Date().toISOString() };
        if (status) patch.status = status;
        const { error } = await supabase.from('books').update(patch).eq('id', book.id);
        if (error) throw error;
        const oldCoverPath = getOwnCoverPath(book.cover_url, userId);
        if (uploadedCoverUrl && oldCoverPath) {
          const { error: removeError } = await supabase.storage.from('covers').remove([oldCoverPath]);
          if (removeError) console.warn('The previous book cover could not be removed:', removeError);
        }
        setFile(null);
        setOk(status === 'published' ? 'Published.' : 'Saved.');
        if (onSaved) onSaved();
      } else {
        const { data, error } = await supabase.from('books')
          .insert({ ...fields, author_id: userId, status: status || 'draft' })
          .select('id').single();
        if (error) throw error;
        if (onSaved) onSaved(data.id);
      }
    } catch (e) {
      if (uploadedCoverUrl) {
        const uploadedCoverPath = getOwnCoverPath(uploadedCoverUrl, userId);
        if (uploadedCoverPath) {
          const { error: cleanupError } = await supabase.storage.from('covers').remove([uploadedCoverPath]);
          if (cleanupError) console.warn('The new book cover upload could not be cleaned up:', cleanupError);
        }
      }
      setErr(friendly(e, 'We could not save your book. Please try again.'));
    }
    setBusy(false);
  }

  const shownCover = { title: title || 'Your title', book_type: type, cover_url: preview || (book ? book.cover_url : null), author_name: '' };
  const hasCover = Boolean(preview || (book && book.cover_url));
  const readyItems = [Boolean(title.trim()), Boolean(description.trim()), Boolean(genreId), hasCover];
  const completion = Math.round(readyItems.filter(Boolean).length / readyItems.length * 100);

  return (
    <form className="card book-form-studio" onSubmit={(e) => { e.preventDefault(); save(null); }} noValidate>
      <div className="book-form-intro"><p className="mono">NEW BOOK</p><h2 className="h2">Create your book</h2><p className="muted">Add your book details, synopsis, genre and cover.</p><div className="book-form-progress"><span style={{width:completion + "%"}} /></div><div className="row between"><span className="fine">Book checklist</span><b className="book-form-percent">{completion}% ready</b></div><div className="book-form-checks"><span className={readyItems[0] ? "done" : ""}>Title</span><span className={readyItems[1] ? "done" : ""}>Synopsis</span><span className={readyItems[2] ? "done" : ""}>Genre</span><span className={readyItems[3] ? "done" : ""}>Cover</span></div></div>
      <section className="book-form-section"><div><h3>Book details</h3></div>
      <div className="field">
        <label htmlFor="b-title">Book title</label>
        <input id="b-title" className="in" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
      </div>
      <div className="field">
        <span className="lab" id="lab-type">Format</span>
        <div className="seg" role="radiogroup" aria-labelledby="lab-type">
          <input type="radio" name="type" id="t-text" checked={type === 'text'} disabled={locked} onChange={() => setType('text')} /><label htmlFor="t-text">Text book</label>
          <input type="radio" name="type" id="t-comic" checked={type === 'comic'} disabled={locked} onChange={() => setType('comic')} /><label htmlFor="t-comic">Comic</label>
        </div>
        <span className="fine">{locked ? 'The format cannot change once chapters exist.' : type === 'comic' ? 'Comics are chapters made of page images, read top to bottom.' : 'Text books are chapters of written text.'}</span>
      </div>
      <div className="field">
        <label htmlFor="b-story-status">Story status</label>
        <select id="b-story-status" className="in" value={storyStatus} onChange={(e) => setStoryStatus(e.target.value)}>
          <option value="ongoing">Ongoing — new chapters coming</option>
          <option value="completed">Completed — story has ended</option>
          <option value="hiatus">On hiatus — updates paused</option>
        </select>
        <span className="fine">You can change this later from the book editor.</span>
      </div>
      <div className="field">
        <div className="row between"><label htmlFor="b-desc">Synopsis</label><span className="fine">{description.length}/2,000</span></div>
        <textarea id="b-desc" className="in book-description" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} placeholder="Write a synopsis of your story. Introduce the main characters, the central conflict and what readers can expect." />
        <span className="fine">Summarise the story and its central conflict. Avoid revealing major spoilers.</span>
      </div></section>
      <section className="book-form-section"><div><h3>Genre and tags</h3></div>
      <div className="field">
        <label htmlFor="b-genre">Genre</label>
        <select id="b-genre" className="in" value={genreId} onChange={(e) => setGenreId(e.target.value)}>
          <option value="">Choose a genre</option>
          {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="b-tags">Tags (optional)</label>
        <input id="b-tags" className="in" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="lagos, family, secrets" />
        <span className="fine">Separate with commas. Readers can find your book by tag.</span>
      </div>
      </section><section className="book-form-section"><div><h3>Book cover</h3></div>
      <div className="field">
        <label htmlFor="b-cover">Cover</label>
        <div className="coverpick">
          <Cover b={shownCover} />
          <div className="stack" style={{ gap: '0.5rem' }}>
            <input id="b-cover" className="in" type="file" accept="image/png,image/jpeg,image/webp" onChange={pick} />
            <span className="fine">Best at a 2:3 ratio, for example 800 by 1200 pixels. JPG, PNG or WebP, up to 8 MB. Palixia automatically compresses the cover for faster loading. Without a cover, Palixia makes a purple one from your title.</span>
          </div>
        </div>
      </div>
      </section>
      <p className="msg-err" role="alert">{err}</p>
      {ok && <p className="msg-ok" role="status">{ok}</p>}
      <div className="row">
        <button className="btn ghost" type="button" disabled={busy} onClick={() => save(book ? (book.status === 'published' ? 'published' : 'draft') : 'draft')}>{busy ? 'Saving...' : 'Save Draft'}</button>
        {(!book || book.status !== 'published') && (
          <button className="btn" type="button" disabled={busy} onClick={() => save('published')}>Publish</button>
        )}
      </div>
    </form>
  );
}
