'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import PublishLink from '@/components/PublishLink';
import { supabase, configured } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import Cover from '@/components/Cover';
import PwaHome from '@/components/PwaHome';
import NewsletterSignup from '@/components/NewsletterSignup';

// Keep catalogue list queries lean: the view also exposes computed chapter_count/search fields.
const BOOK_CARD_FIELDS = 'id,author_id,title,description,cover_url,book_type,tags,reads,featured,is_sample,created_at,genre_id,genre_name,genre_slug,author_name,author_username,author_avatar,story_status';

export default function Home() {
  const { user } = useAuth();
  const [isInstalledPwa, setIsInstalledPwa] = useState(false);
  const [data, setData] = useState(null);
  const [featuredStories, setFeaturedStories] = useState([]);
  const [freshStories, setFreshStories] = useState([]);
  const [quickReads, setQuickReads] = useState([]);
  const [originals, setOriginals] = useState([]);
  const [genres, setGenres] = useState([]);
  const [continueReading, setContinueReading] = useState([]);
  const [followedUpdates, setFollowedUpdates] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [recommendationNote, setRecommendationNote] = useState('');
  const [failed, setFailed] = useState(false);
  const [creatorBook, setCreatorBook] = useState(null);
  const [chapterMeta, setChapterMeta] = useState({});
  const [creatorBio, setCreatorBio] = useState('');
  const publishBenefits = [
    { icon: '✦', title: 'Free to publish', text: 'Share your stories without a publishing fee.' },
    { icon: '♡', title: 'You keep your rights', text: 'Your original work remains yours.' },
    { icon: '⌕', title: 'Get discovered', text: 'Help new readers find your books and stories.' },
    { icon: '▤', title: 'Your own author page', text: 'Showcase your work in one place.' },
    { icon: '♡', title: 'Earn through reader support', text: 'Readers can support authors through Palixia Sparks.' },
  ];

  useEffect(() => {
    const standalone = () => window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: minimal-ui)').matches || window.navigator.standalone === true;
    const syncStandalone = () => setIsInstalledPwa(standalone());
    syncStandalone();
    const media = window.matchMedia('(display-mode: standalone)');
    media.addEventListener?.('change', syncStandalone);
    window.addEventListener('appinstalled', syncStandalone);
    return () => {
      media.removeEventListener?.('change', syncStandalone);
      window.removeEventListener('appinstalled', syncStandalone);
    };
  }, []);



  useEffect(() => {
    let cancelled = false;
    if (!configured) {
      setData({ trending: [] });
      setFeaturedStories([]);
      setFreshStories([]);
      setContinueReading([]);
      setFollowedUpdates([]);
      setRecommended([]);
      return () => { cancelled = true; };
    }

    // Fetch the primary homepage shelf first. The page no longer waits for every
    // secondary section, author lookup, or personalized recommendation query.
    (async () => {
      try {
        const { data: trendingData, error: trendingError } = await supabase
          .from('book_cards')
          .select(BOOK_CARD_FIELDS)
          .order('reads', { ascending: false })
          .limit(8);
        if (trendingError) throw trendingError;
        if (cancelled) return;
        setData({ trending: trendingData || [] });
        setFailed(false);
      } catch (error) {
        console.error('[Palixia home] Primary stories could not load:', error);
        if (!cancelled) setFailed(true);
      }
    })();

    // Secondary homepage content is independent: slow sections must not hold back
    // the first visible book shelf.
    const loadOptional = (label, query, apply) => {
      Promise.resolve(query).then(({ data: resultData, error }) => {
        if (cancelled) return;
        if (error) {
          console.warn('[Palixia home] ' + label + ' could not load:', error);
          return;
        }
        apply(resultData || []);
      }).catch((error) => {
        if (!cancelled) console.warn('[Palixia home] ' + label + ' could not load:', error);
      });
    };

    loadOptional('Featured stories',
      supabase.from('book_cards').select(BOOK_CARD_FIELDS).eq('featured', true).order('reads', { ascending: false }).limit(6),
      (featuredData) => setFeaturedStories(featuredData));
    loadOptional('Fresh stories',
      supabase.from('book_cards').select(BOOK_CARD_FIELDS).order('created_at', { ascending: false }).limit(8),
      (freshData) => setFreshStories(freshData));
    loadOptional('Quick reads',
      supabase.from('book_cards').select(BOOK_CARD_FIELDS).eq('genre_slug', 'short-stories').order('reads', { ascending: false }).limit(8),
      (quickReadData) => setQuickReads(quickReadData));
    loadOptional('Genres',
      supabase.from('genres').select('*').order('sort'),
      (genreData) => {
        const homepageGenreSlugs = new Set(['romance', 'thriller', 'crime', 'mystery', 'fantasy', 'horror', 'drama', 'sci-fi', 'short-stories']);
        setGenres(genreData.filter((genre) => homepageGenreSlugs.has(genre.slug)));
      });
    loadOptional('Palixia Originals',
      supabase.from('palixia_originals_home_cards_v2').select(BOOK_CARD_FIELDS).order('created_at', { ascending: false }).limit(8),
      (originalData) => setOriginals(originalData));

    supabase.from('creator_of_week').select('book_id').eq('id', true).maybeSingle()
      .then(async ({ data: creatorSelection, error }) => {
        if (cancelled) return;
        if (error) {
          console.warn('[Palixia home] Creator of the Week selection could not load:', error);
          return;
        }
        const selectedBookId = creatorSelection?.book_id;
        if (!selectedBookId) {
          setCreatorBook(null);
          return;
        }
        const { data: selected, error: selectedError } = await supabase
          .from('book_cards').select(BOOK_CARD_FIELDS).eq('id', selectedBookId).maybeSingle();
        if (cancelled) return;
        if (selectedError) console.warn('[Palixia home] Creator of the Week book could not load:', selectedError);
        else if (selected) setCreatorBook(selected);
      })
      .catch((error) => {
        if (!cancelled) console.warn('[Palixia home] Creator of the Week could not load:', error);
      });

    // Personalized shelves are only requested for signed-in readers and run in the
    // background, so their larger queries never block the public homepage.
    if (!user) {
      setContinueReading([]);
      setFollowedUpdates([]);
      setRecommended([]);
      setRecommendationNote('');
    } else {
      (async () => {
        try {
          const [progressResult, savedResult, followsResult, finishedResult, popularCandidatesResult, freshCandidatesResult] = await Promise.all([
            supabase.from('reading_progress').select('book_id,chapter_id,progress,updated_at')
              .eq('user_id', user.id).lt('progress', 100).order('updated_at', { ascending: false }).limit(12),
            supabase.from('bookmarks').select('book_id').eq('user_id', user.id).is('chapter_id', null).limit(100),
            supabase.from('follows').select('author_id').eq('user_id', user.id).limit(100),
            supabase.from('reading_progress').select('book_id').eq('user_id', user.id).eq('progress', 100).limit(100),
            // Mix popular and recently added stories so newer books are not buried
            // simply because they have not had time to collect reads.
            supabase.from('book_cards').select(BOOK_CARD_FIELDS).order('reads', { ascending: false }).limit(60),
            supabase.from('book_cards').select(BOOK_CARD_FIELDS).order('created_at', { ascending: false }).limit(60),
          ]);
          if (cancelled) return;
          if (progressResult.error || savedResult.error || followsResult.error) {
            throw new Error('Personalized reading data could not load');
          }

          const progressRows = progressResult.data || [];
          const savedIds = (savedResult.data || []).map((row) => row.book_id).filter(Boolean);
          const progressIds = progressRows.map((row) => row.book_id).filter(Boolean);
          const finishedIds = finishedResult.error ? [] : (finishedResult.data || []).map((row) => row.book_id).filter(Boolean);
          const followedAuthors = new Set((followsResult.data || []).map((row) => row.author_id));
          const historyIds = [...new Set([...savedIds, ...progressIds, ...finishedIds])];

          const [historyResult, followedBooksResult] = await Promise.all([
            historyIds.length
              ? supabase.from('book_cards').select(BOOK_CARD_FIELDS).in('id', historyIds)
              : Promise.resolve({ data: [], error: null }),
            followedAuthors.size
              ? supabase.from('book_cards').select('id,title,cover_url,book_type,is_sample,author_id,author_name').in('author_id', [...followedAuthors]).limit(100)
              : Promise.resolve({ data: [], error: null }),
          ]);
          if (cancelled) return;
          if (historyResult.error) throw new Error('Reading history could not load');
          const historyBooks = historyResult.data || [];
          const historyById = new Map(historyBooks.map((book) => [book.id, book]));
          const continueRows = progressRows.map((row) => {
            const book = historyById.get(row.book_id);
            return book ? { ...book, progress: row.progress, chapter_id: row.chapter_id, updated_at: row.updated_at } : null;
          }).filter(Boolean);
          setContinueReading(continueRows);

          setFollowedUpdates([]);
          if (!followedBooksResult.error && followedBooksResult.data?.length) {
            const followedBooks = followedBooksResult.data;
            const followedBookIds = followedBooks.map((book) => book.id).filter(Boolean);
            if (followedBookIds.length) {
              const chapterResult = await supabase.from('chapters')
                .select('id,book_id,title,updated_at').in('book_id', followedBookIds)
                .eq('status', 'published').order('updated_at', { ascending: false }).limit(8);
              if (!cancelled && !chapterResult.error) {
                const bookById = new Map(followedBooks.map((book) => [book.id, book]));
                setFollowedUpdates((chapterResult.data || []).map((chapter) => {
                  const book = bookById.get(chapter.book_id);
                  return book ? {
                    ...chapter,
                    book_title: book.title,
                    cover_url: book.cover_url,
                    book_type: book.book_type,
                    is_sample: book.is_sample,
                    author_name: book.author_name || '',
                  } : null;
                }).filter(Boolean));
              }
            }
          } else if (followedBooksResult.error) {
            console.warn('[Palixia home] Followed-author books could not load:', followedBooksResult.error);
          }

          if (popularCandidatesResult.error && freshCandidatesResult.error) {
            console.warn('[Palixia home] Recommendation candidates could not load:', popularCandidatesResult.error);
            setRecommended([]);
            return;
          }

          // Combine both candidate pools and remove duplicates before ranking.
          const candidateById = new Map();
          for (const book of [
            ...(popularCandidatesResult.data || []),
            ...(freshCandidatesResult.data || []),
          ]) {
            if (book?.id) candidateById.set(book.id, book);
          }

          const progressByBook = new Map(progressRows.map((row) => [row.book_id, Number(row.progress) || 0]));
          const savedBookIds = new Set(savedIds);
          const finishedBookIds = new Set(finishedIds);
          const genreWeights = new Map();
          const tagWeights = new Map();

          // Finished and actively read books are stronger preference signals than
          // a casual bookmark, while bookmarks still contribute useful context.
          for (const book of historyBooks) {
            const progress = progressByBook.get(book.id) || 0;
            const weight = finishedBookIds.has(book.id)
              ? 3.5
              : progressByBook.has(book.id)
                ? 1.5 + (progress / 100) * 2
                : savedBookIds.has(book.id) ? 2 : 1;

            if (book.genre_id) {
              genreWeights.set(book.genre_id, (genreWeights.get(book.genre_id) || 0) + weight * 2);
            }
            for (const tag of (Array.isArray(book.tags) ? book.tags : [])) {
              const key = String(tag).toLowerCase().trim();
              if (key) tagWeights.set(key, (tagWeights.get(key) || 0) + weight);
            }
          }

          const alreadyKnown = new Set(historyIds);
          const candidates = [...candidateById.values()].filter((book) => !alreadyKnown.has(book.id));
          const hasHistory = genreWeights.size > 0 || tagWeights.size > 0 || followedAuthors.size > 0;
          const now = Date.now();

          const ranked = candidates.map((book) => {
            let score = 0;
            if (book.genre_id) score += genreWeights.get(book.genre_id) || 0;

            const candidateTags = Array.isArray(book.tags) ? book.tags : [];
            const matchingTags = new Set(candidateTags.map((tag) => String(tag).toLowerCase().trim()).filter(Boolean));
            for (const tag of matchingTags) score += tagWeights.get(tag) || 0;

            if (followedAuthors.has(book.author_id)) score += 5;

            // A small recency boost helps fresh work surface without overpowering
            // stronger genre/tag matches. Popularity is logarithmic, not dominant.
            const createdAt = book.created_at ? new Date(book.created_at).getTime() : NaN;
            const ageDays = Number.isFinite(createdAt)
              ? Math.max(0, (now - createdAt) / 86400000)
              : 365;
            const freshnessBoost = Math.max(0, 2 - ageDays / 45);
            const popularityBoost = Math.log1p(Math.max(0, Number(book.reads) || 0)) * 0.15;
            score += freshnessBoost + popularityBoost;

            return { book, score };
          }).sort((left, right) => right.score - left.score || (right.book.reads || 0) - (left.book.reads || 0));

          // Keep one author from taking over the whole shelf when their catalogue
          // contains several highly ranked books.
          const diversified = [];
          const authorCounts = new Map();
          for (const item of ranked) {
            const authorId = item.book.author_id || 'unknown';
            const count = authorCounts.get(authorId) || 0;
            if (count >= 2) continue;
            diversified.push(item.book);
            authorCounts.set(authorId, count + 1);
            if (diversified.length === 8) break;
          }

          if (cancelled) return;
          setRecommended(diversified);
          setRecommendationNote(hasHistory
            ? 'Matched to the genres, themes and authors connected to your reading, with room for newer stories.'
            : 'A mix of popular and recently published stories. Your picks will become more personal as you read and save books.');
        } catch (error) {
          console.warn('[Palixia home] Personalized shelves could not load:', error);
        }
      })();
    }

    return () => { cancelled = true; };
  }, [user?.id]);

  const featured = data && featuredStories.length ? featuredStories : data ? data.trending.slice(0, 3) : [];
  const picks = user ? (recommended.length ? recommended : (data ? data.trending.slice(0, 8) : [])) : [];


  const publicStories = [...(data?.trending || []), ...freshStories]
    .filter((book, index, all) => book?.id && all.findIndex((item) => item.id === book.id) === index)
    .slice(0, 12);

  useEffect(() => {
    let cancelled = false;
    if (!configured || !publicStories.length) return () => { cancelled = true; };
    Promise.all(publicStories.map(async (book) => {
      const { data: latest, count, error } = await supabase.from('chapters')
        .select('id,updated_at', { count: 'exact' }).eq('book_id', book.id)
        .eq('status', 'published').order('updated_at', { ascending: false }).limit(1).maybeSingle();
      if (error) return [book.id, null];
      return [book.id, { count: count || 0, updatedAt: latest?.updated_at || null }];
    })).then((entries) => { if (!cancelled) setChapterMeta(Object.fromEntries(entries)); })
      .catch((error) => console.warn('[Palixia home] Chapter metadata could not load:', error));
    return () => { cancelled = true; };
  }, [configured, publicStories.map((book) => book.id).join('|')]);

  useEffect(() => {
    let cancelled = false;
    if (!configured || !creatorBook?.author_id) { setCreatorBio(''); return () => { cancelled = true; }; }
    supabase.from('profiles').select('bio').eq('id', creatorBook.author_id).maybeSingle()
      .then(({ data: profile, error }) => { if (!cancelled && !error) setCreatorBio(profile?.bio || ''); })
      .catch(() => { if (!cancelled) setCreatorBio(''); });
    return () => { cancelled = true; };
  }, [creatorBook?.author_id]);

  const timeAgo = (value) => {
    if (!value) return '';
    const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
    if (seconds < 3600) return `Updated ${Math.max(1, Math.floor(seconds / 60))}m ago`;
    if (seconds < 86400) return `Updated ${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `Updated ${Math.floor(seconds / 86400)}d ago`;
    return `Updated ${new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
  };

  if (isInstalledPwa) {
    return (
      <PwaHome
        user={user}
        creatorBook={creatorBook}
        continueReading={continueReading}
        followedUpdates={followedUpdates}
        picks={picks}
        recommendationNote={recommendationNote}
        trending={data?.trending || []}
        freshStories={freshStories}
        quickReads={quickReads}
        originals={originals}
        featured={featured}
        genres={genres}
      />
    );
  }


  return (
    <main className="editorial-home">
      <section className="editorial-intro" aria-labelledby="editorial-title">
        <nav className="editorial-site-links" aria-label="Explore Palixia"><Link href="/discover">Discover</Link><Link href="/categories">Genres</Link><Link href="/authors">Authors</Link><PublishLink>Publish</PublishLink></nav>
        <div className="editorial-intro-copy">
          <p className="editorial-kicker">PALIXIA · INDEPENDENT FICTION</p>
          <h1 id="editorial-title">Stories worth staying up for.</h1>
          <p>Read independent web fiction for free. Publish your chapters and receive reader tips through Sparks.</p>
        </div>
        <nav className="editorial-genre-nav" aria-label="Browse by genre">
          {[
            ['Fantasy', 'fantasy'], ['Sci-Fi', 'sci-fi'], ['Romance', 'romance'],
            ['Thriller', 'thriller'], ['Mystery', 'mystery'], ['Slice of Life', 'slice-of-life'],
          ].map(([label, slug]) => <Link key={slug} href={'/discover?genre=' + slug}>{label}</Link>)}
        </nav>
      </section>

      {failed && <p className="editorial-notice" role="status">Stories could not load just now. Please refresh and try again.</p>}

      {publicStories.length > 0 && (
        <section className="editorial-stories" aria-labelledby="editorial-stories-title">
          <div className="editorial-section-heading">
            <div><h2 id="editorial-stories-title">Trending &amp; recently updated</h2><p>What readers are opening and writers are adding to.</p></div>
            <Link href="/discover">Browse all stories <span aria-hidden="true">→</span></Link>
          </div>
          <div className="editorial-book-grid">
            {publicStories.map((book) => {
              const meta = chapterMeta[book.id];
              const status = ({ ongoing: 'Ongoing', completed: 'Completed', hiatus: 'On hiatus' })[book.story_status] || 'Ongoing';
              return (
                <article className="editorial-book" key={book.id}>
                  <Link className="editorial-book-cover" href={'/book/' + book.id} aria-label={'Read ' + book.title}><Cover b={book} /></Link>
                  <div className="editorial-book-copy">
                    <div className="editorial-book-byline"><span>{book.genre_name || (Array.isArray(book.tags) ? book.tags[0] : '') || 'Fiction'}</span><span>{status}</span></div>
                    <h3><Link href={'/book/' + book.id}>{book.title}</Link></h3>
                    <p className="editorial-author">by {book.author_name || 'Palixia author'}</p>
                    {meta && <p className="editorial-book-meta">{meta.count} {meta.count === 1 ? 'chapter' : 'chapters'}{meta.updatedAt ? ' · ' + timeAgo(meta.updatedAt) : ''}</p>}
                    {book.description && <p className="editorial-book-hook">{book.description}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {creatorBook && (
        <section className="editorial-author-spotlight" aria-labelledby="spotlight-title">
          <Link className="editorial-spotlight-cover" href={'/book/' + creatorBook.id} aria-label={'Read ' + creatorBook.title}><Cover b={creatorBook} /></Link>
          <div className="editorial-spotlight-copy">
            <p className="editorial-kicker">THIS WEEK ON PALIXIA</p>
            <h2 id="spotlight-title">{creatorBook.author_name || 'Featured writer'}</h2>
            {creatorBio && <p className="editorial-author-bio">{creatorBio}</p>}
            <div className="editorial-spotlight-story">
              <span>Featured story</span><h3>{creatorBook.title}</h3>
              {creatorBook.description && <p>{creatorBook.description}</p>}
            </div>
            <Link className="editorial-text-link" href={'/book/' + creatorBook.id}>Read Chapter 1 <span aria-hidden="true">→</span></Link>
          </div>
        </section>
      )}

      <section className="editorial-sparks" aria-labelledby="sparks-title">
        <div className="editorial-sparks-intro">
          <p className="editorial-kicker">READER SUPPORT</p>
          <h2 id="sparks-title">A simple way to back the writers you read.</h2>
          <p>Sparks are reader tips. They are optional, and reading stories on Palixia remains free.</p>
        </div>
        <ol className="editorial-sparks-steps">
          <li><span>01</span><div><h3>Get Sparks</h3><p>Choose a Sparks package and add it to your wallet.</p></div></li>
          <li><span>02</span><div><h3>Tip an author</h3><p>Send Sparks to a writer whose work you want to support.</p></div></li>
          <li><span>03</span><div><h3>Support their work</h3><p>Authors receive 90% of each tip. Palixia keeps 10% to support the platform.</p></div></li>
        </ol>
        <p className="editorial-rights-note">Publishing is free. Authors keep 100% of their story rights.</p>
      </section>

      <section className="editorial-writer-cta">
        <div><p className="editorial-kicker">FOR WRITERS</p><h2>Put your next chapter out into the world.</h2><p>Publish your work for free, keep your rights, and let readers support you through Sparks.</p></div>
        <PublishLink className="editorial-writer-button">Upload your first chapter <span aria-hidden="true">→</span></PublishLink>
      </section>

      <NewsletterSignup />
    </main>
  );
}
