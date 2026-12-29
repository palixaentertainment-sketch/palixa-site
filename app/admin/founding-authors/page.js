'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Guard from '@/components/Guard';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

function FoundingAuthorsAdmin() {
  const { user } = useAuth();
  const [authors, setAuthors] = useState([]);
  const [books, setBooks] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [genres, setGenres] = useState([]);
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedAuthorId, setSelectedAuthorId] = useState('');
  const [featuredBookId, setFeaturedBookId] = useState('');
  const [bioOverride, setBioOverride] = useState('');
  const [genreLabel, setGenreLabel] = useState('');
  const [position, setPosition] = useState('0');
  const [weeklyVerified, setWeeklyVerified] = useState(false);
  const [repliesVerified, setRepliesVerified] = useState(false);
  const [isPublished, setIsPublished] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    const [authorResult, bookResult, chapterResult, genreResult, entryResult] = await Promise.all([
      supabase.from('profiles').select('id,name,username,avatar_url,bio,created_at,status').in('role', ['author', 'admin']).order('created_at', { ascending: true }).limit(1000),
      supabase.from('books').select('id,title,author_id,genre_id,cover_url,status').eq('status', 'published').order('created_at', { ascending: false }).limit(2000),
      supabase.from('chapters').select('id,book_id,status').eq('status', 'published').limit(10000),
      supabase.from('genres').select('id,name').order('sort', { ascending: true }),
      supabase.from('founding_authors').select('*').order('position', { ascending: true }).order('created_at', { ascending: true }),
    ]);
    const failed = [authorResult, bookResult, chapterResult, genreResult, entryResult].find((result) => result.error);
    if (failed) {
      setError('Founding Authors needs its database setup. Run supabase/founding_authors.sql in the Supabase SQL Editor, then refresh. Details: ' + failed.error.message);
    } else {
      setAuthors(authorResult.data || []);
      setBooks(bookResult.data || []);
      setChapters(chapterResult.data || []);
      setGenres(genreResult.data || []);
      setEntries(entryResult.data || []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Bring the editor into view after an author is selected, especially on mobile
  // where the editor sits below the author list.
  useEffect(() => {
    if (!selectedAuthorId) return;
    document.getElementById('founding-author-editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [selectedAuthorId]);

  const bookCounts = useMemo(() => books.reduce((map, book) => {
    map[book.author_id] = (map[book.author_id] || 0) + 1;
    return map;
  }, {}), [books]);

  const chapterCounts = useMemo(() => {
    const bookOwners = new Map(books.map((book) => [book.id, book.author_id]));
    return chapters.reduce((map, chapter) => {
      const ownerId = bookOwners.get(chapter.book_id);
      if (ownerId) map[ownerId] = (map[ownerId] || 0) + 1;
      return map;
    }, {});
  }, [books, chapters]);

  const entryByAuthor = useMemo(() => new Map(entries.map((entry) => [entry.author_id, entry])), [entries]);
  const filteredAuthors = useMemo(() => {
    const q = search.trim().toLowerCase();
    return authors.filter((author) => {
      const hasPublishedBook = (bookCounts[author.id] || 0) > 0;
      const matches = [author.name, author.username].some((value) => String(value || '').toLowerCase().includes(q));
      return author.status === 'active' && hasPublishedBook && matches;
    });
  }, [authors, bookCounts, search]);

  const selectedAuthor = authors.find((author) => author.id === selectedAuthorId) || null;
  const selectedBooks = books.filter((book) => book.author_id === selectedAuthorId);
  const selectedBook = selectedBooks.find((book) => book.id === featuredBookId) || null;
  const selectedGenre = genres.find((genre) => genre.id === selectedBook?.genre_id)?.name || '';

  function chooseAuthor(author) {
    const existing = entryByAuthor.get(author.id);
    const authorBooks = books.filter((book) => book.author_id === author.id);
    setSelectedAuthorId(author.id);
    setFeaturedBookId(existing?.featured_book_id || authorBooks[0]?.id || '');
    setBioOverride(existing?.bio_override || '');
    setGenreLabel(existing?.genre_label || '');
    setPosition(String(existing?.position ?? entries.length));
    setWeeklyVerified(Boolean(existing?.weekly_chapter_commitment_verified));
    setRepliesVerified(Boolean(existing?.reader_replies_verified));
    setIsPublished(Boolean(existing?.is_published));
    setError('');
    setNotice('');
  }

  async function saveAuthor(event) {
    event.preventDefault();
    if (!selectedAuthor || !featuredBookId) {
      setError('Choose an author and one of their published books.');
      return;
    }
    if (isPublished && (!weeklyVerified || !repliesVerified)) {
      setError('Verify the three-week publishing commitment and reader replies before publishing this author.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    const payload = {
      author_id: selectedAuthor.id,
      featured_book_id: featuredBookId,
      bio_override: bioOverride.trim() || null,
      genre_label: genreLabel.trim() || null,
      position: Number.isFinite(Number(position)) ? Math.max(0, Math.trunc(Number(position))) : entries.length,
      weekly_chapter_commitment_verified: weeklyVerified,
      reader_replies_verified: repliesVerified,
      is_published: isPublished,
      created_by: user?.id || null,
    };
    const { error: saveError } = await supabase.from('founding_authors').upsert(payload, { onConflict: 'author_id' });
    setBusy(false);
    if (saveError) {
      setError('Could not save this Founding Author. Check the migration and make sure the selected story is still published. Details: ' + saveError.message);
      return;
    }
    setNotice(isPublished ? 'Founding Author saved and published.' : 'Founding Author selection saved as a draft.');
    await load();
  }

  async function removeAuthor(authorId) {
    if (!window.confirm('Remove this author from the Founding Authors programme? Their Palixia account, books and chapters will remain unchanged.')) return;
    setBusy(true);
    setError('');
    setNotice('');
    const { error: removeError } = await supabase.from('founding_authors').delete().eq('author_id', authorId);
    setBusy(false);
    if (removeError) setError('Could not remove this Founding Author: ' + removeError.message);
    else {
      setNotice('Author removed from the Founding Authors programme. Their account and stories were not changed.');
      if (selectedAuthorId === authorId) setSelectedAuthorId('');
      await load();
    }
  }

  return (
    <main className="wrap page stack">
      <div className="stack">
        <Link href="/admin" className="fine">← Back to admin dashboard</Link>
        <div className="sechead">
          <div>
            <span className="fine">PALIXIA · PRIVATE ADMIN</span>
            <h1 className="h1">Founding Authors</h1>
            <p className="muted">Select authors manually, review their publishing activity and manage who appears in the public directory.</p>
          </div>
          <button className="btn ghost small" type="button" onClick={load} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh'}</button>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><span className="mono">Authors available</span><b>{authors.filter((author) => author.status === 'active').length}</b></div>
        <div className="stat"><span className="mono">Selected</span><b>{entries.length}</b></div>
        <div className="stat"><span className="mono">Published</span><b>{entries.filter((entry) => entry.is_published).length}</b></div>
        <div className="stat"><span className="mono">Draft selections</span><b>{entries.filter((entry) => !entry.is_published).length}</b></div>
      </div>

      {error && <p className="msg-err" role="alert">{error}</p>}
      {notice && <p className="msg-ok" role="status">{notice}</p>}
      {loading ? <p className="muted">Loading authors and publishing activity…</p> : (
        <>
          <section className="stack">
            <div className="sechead"><h2 className="h2">Current Founding Authors</h2><span className="badge">{entries.length} selected</span></div>
            <p className="fine">Draft selections are visible only to admins. Published entries appear on the public Founding Authors page.</p>
            {entries.length ? (
              <div className="tablewrap">
                <table>
                  <thead><tr><th>Author</th><th>Featured story</th><th>Publishing checks</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>
                    {entries.map((entry) => {
                      const author = authors.find((item) => item.id === entry.author_id);
                      const book = books.find((item) => item.id === entry.featured_book_id);
                      return (
                        <tr key={entry.id}>
                          <td><b>{author?.name || 'Author unavailable'}</b><br/><span className="fine">@{author?.username || 'unknown'}</span></td>
                          <td>{book?.title || 'Published story unavailable'}</td>
                          <td><span className="fine">3-week publishing: {entry.weekly_chapter_commitment_verified ? 'Verified' : 'Not verified'}<br/>Reader replies: {entry.reader_replies_verified ? 'Verified' : 'Not verified'}</span></td>
                          <td><span className="badge">{entry.is_published ? 'Published' : 'Draft'}</span></td>
                          <td><div className="row" style={{gap:'.35rem',flexWrap:'wrap'}}><button className="btn ghost small" type="button" onClick={() => author && chooseAuthor(author)}>Manage</button><button className="btn ghost small" type="button" disabled={busy} onClick={() => removeAuthor(entry.author_id)}>Remove</button></div></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : <p className="fine">No authors have been selected yet.</p>}
          </section>

          <section className="stack">
            <div className="sechead"><h2 className="h2">Choose an author</h2><span className="fine">{filteredAuthors.length} matching authors</span></div>
            <div className="field">
              <label htmlFor="founding-author-search">Search authors</label>
              <input id="founding-author-search" className="in" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or username" />
            </div>
            <div className="stack">
              {filteredAuthors.map((author) => (
                <article className="panel stack" key={author.id} style={{padding:'1rem',border:'1px solid var(--border, #ddd)',borderRadius:'.75rem'}}>
                  <div className="row" style={{alignItems:'center',gap:'.75rem'}}>
                    {author.avatar_url ? <img src={author.avatar_url} alt="" style={{width:44,height:44,borderRadius:'50%',objectFit:'cover'}}/> : <span className="avatar">{(author.name || 'A').slice(0,1).toUpperCase()}</span>}
                    <div className="stack" style={{gap:'.1rem',minWidth:0,flex:1}}>
                      <b>{author.name}</b>
                      <span className="fine">@{author.username} · Joined {new Date(author.created_at).toLocaleDateString()}</span>
                      <span className="fine">{bookCounts[author.id] || 0} published books · {chapterCounts[author.id] || 0} published chapters</span>
                    </div>
                    {entryByAuthor.has(author.id) ? <span className="badge">Selected</span> : <button className="btn small" type="button" onClick={() => chooseAuthor(author)}>Select</button>}
                    {entryByAuthor.has(author.id) && <button className="btn ghost small" type="button" onClick={() => chooseAuthor(author)}>Edit</button>}
                  </div>
                </article>
              ))}
              {!filteredAuthors.length && <p className="fine">No active authors with published books match this search.</p>}
            </div>
          </section>

          {selectedAuthor && (
            <section className="stack" id="founding-author-editor">
              <div className="sechead"><h2 className="h2">Manage {selectedAuthor.name}</h2><button className="btn ghost small" type="button" onClick={() => setSelectedAuthorId('')}>Close</button></div>
              <p className="fine">The public page shows the selected author's profile picture, name, genre, biography and featured story. Leave the biography or genre blank to use the author's profile and story genre.</p>
              <form className="stack" onSubmit={saveAuthor}>
                <div className="field">
                  <label htmlFor="founding-featured-book">Featured published story</label>
                  <select id="founding-featured-book" className="in" value={featuredBookId} onChange={(event) => setFeaturedBookId(event.target.value)} required>
                    {selectedBooks.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="founding-genre">Genre (optional override)</label>
                  <input id="founding-genre" className="in" value={genreLabel} onChange={(event) => setGenreLabel(event.target.value)} placeholder={selectedGenre || 'Use the selected story genre'} maxLength={80}/>
                </div>
                <div className="field">
                  <label htmlFor="founding-bio">Author introduction (optional override)</label>
                  <textarea id="founding-bio" className="in" rows={3} maxLength={500} value={bioOverride} onChange={(event) => setBioOverride(event.target.value)} placeholder={selectedAuthor.bio || 'Use the author profile biography'}/>
                </div>
                <div className="field">
                  <label htmlFor="founding-position">Display order</label>
                  <input id="founding-position" className="in" type="number" min="0" step="1" value={position} onChange={(event) => setPosition(event.target.value)}/>
                </div>
                <div className="panel stack" style={{padding:'1rem',border:'1px solid var(--border, #ddd)',borderRadius:'.75rem'}}>
                  <h3 className="h2">Eligibility review</h3>
                  <p className="fine">The public programme asks authors to publish one chapter each week for three consecutive weeks and reply to their readers. Review the author's actual publishing history and reader interactions before confirming these checks.</p>
                  <label className="row" style={{alignItems:'flex-start',gap:'.6rem'}}><input type="checkbox" checked={weeklyVerified} onChange={(event) => setWeeklyVerified(event.target.checked)}/><span>I've verified at least one chapter was published each week for 3 consecutive weeks.</span></label>
                  <label className="row" style={{alignItems:'flex-start',gap:'.6rem'}}><input type="checkbox" checked={repliesVerified} onChange={(event) => setRepliesVerified(event.target.checked)}/><span>I've verified the author replies to readers.</span></label>
                  <p className="fine">Palixia shows published book and chapter totals above, but does not infer a three-week publishing streak from chapter creation dates. This review is confirmed manually.</p>
                </div>
                <label className="row" style={{alignItems:'center',gap:'.6rem'}}><input type="checkbox" checked={isPublished} onChange={(event) => setIsPublished(event.target.checked)}/><span>Publish this author on the public Founding Authors page</span></label>
                <div className="row" style={{gap:'.5rem',flexWrap:'wrap'}}>
                  <button className="btn" type="submit" disabled={busy || !featuredBookId}>{busy ? 'Saving…' : 'Save Founding Author'}</button>
                  <button className="btn ghost" type="button" onClick={() => setSelectedAuthorId('')}>Cancel</button>
                </div>
              </form>
            </section>
          )}
        </>
      )}
    </main>
  );
}

export default function FoundingAuthorsAdminPage() {
  return <Guard roles={['admin']}><FoundingAuthorsAdmin /></Guard>;
}
