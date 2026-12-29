'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';
import '../founding-authors.css';

function FoundingBadge() {
  return (
    <svg className="fa-badge" viewBox="0 0 34 34" role="img" aria-label="Founding Author">
      <circle cx="17" cy="17" r="16" fill="#5b16c9" stroke="var(--fa-bg)" strokeWidth="2" />
      <path d="M17 8l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L17 21.4l-5.3 2.9 1.1-5.9-4.4-4.1 6-.8z" fill="#fff" />
    </svg>
  );
}

export default function FoundingAuthorsPage() {
  const [authors, setAuthors] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!configured) {
        if (active) setAuthors([]);
        return;
      }
      const { data: entries, error } = await supabase
        .from('founding_authors')
        .select('author_id,featured_book_id,bio_override,genre_label,position')
        .eq('is_published', true)
        .eq('weekly_chapter_commitment_verified', true)
        .eq('reader_replies_verified', true)
        .order('position', { ascending: true })
        .order('created_at', { ascending: true });

      if (error || !entries?.length) {
        if (active) setAuthors([]);
        return;
      }

      const authorIds = entries.map((entry) => entry.author_id);
      const bookIds = entries.map((entry) => entry.featured_book_id);
      const [profileResult, bookResult] = await Promise.all([
        supabase.from('profiles').select('id,name,username,avatar_url,bio,role,status').in('id', authorIds),
        supabase.from('books').select('id,title,genre_id,author_id,status').in('id', bookIds).eq('status', 'published'),
      ]);

      const profiles = new Map((profileResult.data || []).map((profile) => [profile.id, profile]));
      const books = new Map((bookResult.data || []).map((book) => [book.id, book]));
      const genreIds = [...new Set((bookResult.data || []).map((book) => book.genre_id).filter(Boolean))];
      const genreResult = genreIds.length
        ? await supabase.from('genres').select('id,name').in('id', genreIds)
        : { data: [], error: null };
      const genres = new Map((genreResult.data || []).map((genre) => [genre.id, genre.name]));

      const rows = entries.map((entry) => {
        const profile = profiles.get(entry.author_id);
        const book = books.get(entry.featured_book_id);
        if (!profile || !book || book.author_id !== profile.id || profile.status !== 'active' || !['author', 'admin'].includes(profile.role)) return null;
        return {
          ...entry,
          name: profile.name,
          username: profile.username,
          avatar_url: profile.avatar_url,
          bio: entry.bio_override || profile.bio || '',
          story_title: book.title,
          genre: entry.genre_label || genres.get(book.genre_id) || '',
        };
      }).filter(Boolean);

      if (active) setAuthors(rows);
    }
    load();
    return () => { active = false; };
  }, []);

  const applicationHref = 'mailto:info@palixia.com?subject=Founding%20Author%20Application&body=Hello%20Palixia%2C%0A%0AI%20would%20like%20to%20apply%20to%20become%20a%20Founding%20Author.%0A%0APalixia%20username%3A%20%0AStory%20link%3A%20%0A%0AI%20understand%20the%20programme%20requires%20one%20chapter%20each%20week%20for%20three%20consecutive%20weeks%20and%20engagement%20with%20readers.%0A';

  return (
    <div className="fa-page">
      <main className="fa-main">
        <section className="fa-intro">
          <h1>Founding Authors</h1>
          <p>Meet the first writers building their stories on Palixia.</p>
        </section>

        <section aria-label="Founding authors">
          {authors === null ? (
            <p className="fa-loading">Loading founding authors…</p>
          ) : authors.length ? authors.map((author) => (
            <article className="fa-author" key={author.author_id}>
              <div className="fa-author-top">
                <div className="fa-photo">
                  {author.avatar_url ? (
                    <img src={author.avatar_url} alt={author.name || 'Author'} />
                  ) : (
                    <div className="fa-photo-fallback" aria-hidden="true">{(author.name || 'A').slice(0, 1).toUpperCase()}</div>
                  )}
                  <FoundingBadge />
                </div>
                <div>
                  <h2>{author.name}</h2>
                  {author.genre ? <span className="fa-genre">{author.genre}</span> : null}
                </div>
              </div>
              {author.bio ? <p>{author.bio}</p> : null}
              <Link className="fa-read" href={'/book/' + author.featured_book_id}>Read {author.story_title} →</Link>
            </article>
          )) : (
            <div className="fa-empty">
              <p>Our first Founding Authors will be introduced here soon.</p>
            </div>
          )}
        </section>

        <section className="fa-join">
          <h2>Become a founding author</h2>
          <p>Bring your own story, post one chapter a week for 3 consecutive weeks and reply to your readers. Your work remains yours.</p>
          <a className="fa-apply" href={applicationHref}>Apply now</a>
        </section>
      </main>
    </div>
  );
}
