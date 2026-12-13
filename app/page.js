'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import PublishLink from '@/components/PublishLink';
import { supabase, configured } from '@/lib/supabase';
import { useAuth } from '@/lib/auth';
import { fmtNum, formatBookTitle } from '@/lib/format';
import { genreStyle } from '@/lib/genres';
import Cover from '@/components/Cover';
import BookCard from '@/components/BookCard';
import FeaturedBookHero from '@/components/FeaturedBookHero';
import PalixiaDaily from '@/components/PalixiaDaily';

// Keep catalogue list queries lean: the view also exposes computed chapter_count/search fields.
const BOOK_CARD_FIELDS = 'id,author_id,title,description,cover_url,book_type,tags,reads,featured,is_sample,created_at,genre_id,genre_name,genre_slug,author_name,author_username,author_avatar,story_status';

export default function Home() {
  const { user } = useAuth();
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installHelp, setInstallHelp] = useState('');
  const [data, setData] = useState(null);
  const [featuredStories, setFeaturedStories] = useState([]);
  const [homepageFeaturedBooks, setHomepageFeaturedBooks] = useState([]);
  const [freshStories, setFreshStories] = useState([]);
  const [quickReads, setQuickReads] = useState([]);
  const [readerPicks, setReaderPicks] = useState([]);
  const [romanceBooks, setRomanceBooks] = useState([]);
  const [originals, setOriginals] = useState([]);
  const [genres, setGenres] = useState([]);
  const [continueReading, setContinueReading] = useState([]);
  const [followedUpdates, setFollowedUpdates] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [recommendationNote, setRecommendationNote] = useState('');
  const [failed, setFailed] = useState(false);
  const [creatorBook, setCreatorBook] = useState(null);
  const [creatorDescriptionExpanded, setCreatorDescriptionExpanded] = useState(false);
  const [benefitIndex, setBenefitIndex] = useState(0);
  const publishBenefits = [
    { icon: '', title: 'Free to publish', text: 'Share your stories without a publishing fee.' },
    { icon: '♡', title: 'You keep your rights', text: 'Your original work remains yours.' },
    { icon: '⌕', title: 'Get discovered', text: 'Help new readers find your books and stories.' },
    { icon: '▤', title: 'Your own author page', text: 'Showcase your work in one place.' },
    { icon: '♡', title: 'Earn through reader support', text: 'Readers can support authors through Palixia Sparks.' },
  ];

  useEffect(() => {
    const captureInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const handleInstalled = () => {
      setInstallPrompt(null);
      setIsInstalledPwa(true);
      setInstallHelp('');
    };
    window.addEventListener('beforeinstallprompt', captureInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', captureInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) {
      const ua = window.navigator.userAgent || '';
      const isIOS = /iPad|iPhone|iPod/.test(ua);
      const isAndroid = /Android/.test(ua);
      const isSafari = /^((?!chrome|android).)*safari/i.test(ua);
      if (isIOS) {
        setInstallHelp('On iPhone or iPad: open this page in Safari, tap the Share button, then choose “Add to Home Screen”.');
      } else if (isAndroid) {
        setInstallHelp('On Android: open Palixia in Chrome, tap ⋮ in the top-right corner, then choose “Install app”. If you see “Add to Home screen” instead, choose that. If neither appears, update Chrome and reload Palixia.');
      } else if (isSafari) {
        setInstallHelp('In Safari: use the Share menu and choose “Add to Dock” or “Add to Home Screen”, if available on your device.');
      } else {
        setInstallHelp('Your browser has not offered its install prompt yet. Open the browser menu and look for “Install Palixia” or “Install app”.');
      }
      return;
    }
    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setInstallPrompt(null);
        setInstallHelp('');
      } else {
        setInstallHelp('No problem. You can install Palixia whenever you are ready.');
      }
    } catch (error) {
      console.warn('[Palixia install] Native install prompt failed:', error);
      setInstallHelp('The automatic install prompt is unavailable right now. Open your browser menu and choose “Install app” or “Add to Home screen”.');
    }
  };

  useEffect(() => {
    let cancelled = false;
    const trendingCacheKey = 'palixia-home-trending-v1';
    let hasCachedTrending = false;
    if (!configured) {
      setData({ trending: [] });
      setFeaturedStories([]);
      setFreshStories([]);
      setContinueReading([]);
      setFollowedUpdates([]);
      setRecommended([]);
      return () => { cancelled = true; };
    }

    // Paint the last public trending shelf immediately, then refresh it quietly.
    // This avoids making returning readers wait on the first Supabase round-trip.
    try {
      const cached = window.localStorage.getItem(trendingCacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        const isRecent = Number.isFinite(parsed?.savedAt) && Date.now() - parsed.savedAt < 24 * 60 * 60 * 1000;
        if (isRecent && Array.isArray(parsed?.books)) {
          setData({ trending: parsed.books });
          hasCachedTrending = true;
        }
      }
    } catch (cacheError) {
      console.warn('[Palixia home] Trending cache could not be read:', cacheError);
    }

    // Public shelves use a short-lived local cache so returning readers see
    // real book covers immediately while fresh data is fetched in the background.
    // The cache is only a display shortcut; Supabase remains the source of truth.
    // Load independent homepage shelves concurrently. Each section updates as soon
    // as its own request finishes; one slow shelf no longer delays every section.
    const optionalTasks = [];
    let optionalQueueStarted = false;
    let personalizationTimer;
    const loadOptional = (label, queryFactory, apply) => {
      const cacheKey = 'palixia-home-shelf-v2-' + label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      let hasCachedData = false;

      // Render a recent snapshot before waiting for the network.
      try {
        const cached = JSON.parse(window.localStorage.getItem(cacheKey) || 'null');
        const isRecent = Number.isFinite(cached?.savedAt)
          && Date.now() - cached.savedAt < 10 * 60 * 1000;
        if (isRecent && Array.isArray(cached?.rows)) {
          apply(cached.rows);
          hasCachedData = true;
        }
      } catch (cacheError) {
        console.warn('[Palixia home] ' + label + ' cache could not be read:', cacheError);
      }

      optionalTasks.push(async () => {
        try {
          const { data: resultData, error } = await queryFactory();
          if (cancelled) return;
          if (error) {
            console.warn('[Palixia home] ' + label + ' could not load:', error);
            if (label === 'Readers picks' && !hasCachedData) setFailed(true);
            return;
          }
          const rows = resultData || [];
          try {
            window.localStorage.setItem(cacheKey, JSON.stringify({ savedAt: Date.now(), rows }));
          } catch (cacheError) {
            console.warn('[Palixia home] ' + label + ' cache could not be saved:', cacheError);
          }
          apply(rows);
        } catch (error) {
          if (!cancelled) {
            console.warn('[Palixia home] ' + label + ' could not load:', error);
            if (label === 'Readers picks' && !hasCachedData) setFailed(true);
          }
        }
      });
    };
    const runOptionalQueue = () => {
      if (optionalQueueStarted) return;
      optionalQueueStarted = true;
      Promise.all(optionalTasks.map((task) => task())).catch((error) => {
        if (!cancelled) console.warn('[Palixia home] Optional shelves could not load:', error);
      });
    };

    loadOptional('Homepage featured books', async () => {
      const { data: selections, error } = await supabase
        .from('homepage_featured_books')
        .select('position,book_id')
        .order('position', { ascending: true });
      if (error || !selections?.length) return { data: [], error };
      const ids = selections.map((selection) => selection.book_id).filter(Boolean);
      const { data: selected, error: selectedError } = await supabase
        .from('book_cards')
        .select(BOOK_CARD_FIELDS)
        .in('id', ids);
      if (selectedError) return { data: [], error: selectedError };
      const byId = new Map((selected || []).map((book) => [book.id, book]));
      return { data: selections.map((selection) => byId.get(selection.book_id)).filter(Boolean), error: null };
    }, (rows) => setHomepageFeaturedBooks(rows));
    loadOptional('Featured stories',
      () => supabase.from('book_cards').select(BOOK_CARD_FIELDS).eq('featured', true).order('reads', { ascending: false }).limit(6),
      (featuredData) => setFeaturedStories(featuredData));
    loadOptional('Fresh stories',
      () => supabase.from('book_cards').select(BOOK_CARD_FIELDS).order('created_at', { ascending: false }).limit(8),
      (freshData) => setFreshStories(freshData));
    // One popularity query now powers both Trending and Readers' picks,
    // avoiding a duplicate request for the same ordered catalogue.
    loadOptional('Readers picks',
      () => supabase.from('book_cards').select(BOOK_CARD_FIELDS).order('reads', { ascending: false }).limit(40),
      (pickData) => {
        setReaderPicks(pickData);
        setData({ trending: pickData.slice(0, 8) });
        setFailed(false);
      });
    loadOptional('Romance books',
      () => supabase.from('book_cards').select(BOOK_CARD_FIELDS).eq('genre_slug', 'romance').order('reads', { ascending: false }).limit(8),
      (romanceData) => setRomanceBooks(romanceData));
    loadOptional('Quick reads',
      () => supabase.from('book_cards').select(BOOK_CARD_FIELDS).eq('genre_slug', 'short-stories').order('reads', { ascending: false }).limit(8),
      (quickReadData) => setQuickReads(quickReadData));
    loadOptional('Genres',
      () => supabase.from('genres').select('*').order('sort'),
      (genreData) => {
        const homepageGenreSlugs = new Set(['romance', 'thriller', 'crime', 'mystery', 'fantasy', 'horror', 'drama', 'sci-fi', 'short-stories']);
        setGenres(genreData.filter((genre) => homepageGenreSlugs.has(genre.slug)));
      });
    loadOptional('Palixia Originals',
      () => supabase.from('palixia_originals_home_cards_v2').select(BOOK_CARD_FIELDS).order('created_at', { ascending: false }).limit(8),
      (originalData) => setOriginals(originalData));

    loadOptional('Creator of the Week', async () => {
      const { data: creatorSelection, error } = await supabase.from('creator_of_week').select('book_id').eq('id', true).maybeSingle();
      if (error || !creatorSelection?.book_id) return { data: [], error };
      const { data: selected, error: selectedError } = await supabase.from('book_cards').select(BOOK_CARD_FIELDS).eq('id', creatorSelection.book_id).maybeSingle();
      if (selectedError) return { data: [], error: selectedError };
      return { data: selected ? [selected] : [], error: null };
    }, (creatorRows) => setCreatorBook(creatorRows[0] || null));

    // Start secondary shelves immediately instead of waiting for trending to finish.
    runOptionalQueue();

    // Personalized shelves are only requested for signed-in readers and run in the
    // background, so their larger queries never block the public homepage.
    if (!user) {
      setContinueReading([]);
      setFollowedUpdates([]);
      setRecommended([]);
      setRecommendationNote('');
    } else {
      personalizationTimer = window.setTimeout(() => {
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
      }, 1800);
    }

    return () => {
      cancelled = true;
      if (personalizationTimer) window.clearTimeout(personalizationTimer);
    };
  }, [user?.id]);

  const featured = data && featuredStories.length ? featuredStories : data ? data.trending.slice(0, 3) : [];
  const featuredBookIds = new Set(homepageFeaturedBooks.map((book) => book.id));

  const featuredShelf = featured.filter((book) => !featuredBookIds.has(book.id));
  const trendingIds = new Set((data?.trending || []).map((book) => book.id));
  // Keep the public discovery shelf varied: show at most one book per author.
  const visibleReaderPicks = [];
  const seenPickAuthors = new Set();
  for (const book of readerPicks) {
    if (trendingIds.has(book.id)) continue;
    const authorKey = book.author_id || (book.author_name || '').trim().toLowerCase() || book.id;
    if (seenPickAuthors.has(authorKey)) continue;
    seenPickAuthors.add(authorKey);
    visibleReaderPicks.push(book);
    if (visibleReaderPicks.length === 8) break;
  }
  const picks = user ? (recommended.length ? recommended : (data ? data.trending.slice(0, 8) : [])) : [];

  return (
    <main className="home-discovery">
      {!configured && <p className="notice">Palixia is not connected to its database yet. Follow the setup steps in README.md, then reload this page.</p>}
      {failed && <p className="notice">Some stories could not load right now. Please refresh the page and try again.</p>}
      {data === null && configured && !failed && (
        <section className="home-shelf-section home-trending-skeleton" aria-label="Loading trending stories">
          <div className="sechead"><div><span className="home-section-kicker">WHAT READERS ARE INTO</span><h2 className="h2">🔥 Trending now</h2></div></div>
          <div className="home-skeleton-shelf" aria-hidden="true">
            {[0, 1, 2].map((item) => <div className="home-skeleton-book" key={item}><span /><i /><i /><b /></div>)}
          </div>
        </section>
      )}

      {data && data.trending.length === 0 && configured && !failed && (
        <div className="empty">
          <div><b>No stories are published yet.</b><p>Be the first. Create an author account and publish a book.</p></div>
          <PublishLink className="btn">Publish your story</PublishLink>
        </div>
      )}

      {homepageFeaturedBooks.length > 0 && <FeaturedBookHero books={homepageFeaturedBooks} />}

      <section className="home-events" aria-label="Palixia events">
        <Link className="home-event-half" href="/short-story-competition">
          <span className="home-event-emoji" aria-hidden="true">🏆</span>
          <span className="home-event-title">Short story contest</span>
          <span className="home-event-sub">Opens in January</span>
        </Link>
        <span className="home-event-divider" aria-hidden="true" />
        <Link className="home-event-half" href="/fridays">
          <span className="home-event-emoji" aria-hidden="true">🔍</span>
          <span className="home-event-title">Palixia Friday</span>
          <span className="home-event-sub">Weekly story hunt</span>
        </Link>
      </section>
      <style jsx>{`
        .home-events{display:grid;grid-template-columns:minmax(0,1fr) 1px minmax(0,1fr);background:#1a1530;border:1px solid #3a3166;border-radius:18px;margin:12px 0;overflow:hidden}
        .home-event-half{display:flex;min-width:0;flex-direction:column;align-items:center;justify-content:center;padding:14px 8px;text-align:center;text-decoration:none;transition:background .18s ease}
        .home-event-half:hover,.home-event-half:focus-visible{background:#241d40}
        .home-event-emoji{font-size:38px;line-height:1;margin-bottom:8px}
        .home-event-title{font-size:14px;font-weight:500;color:#f1eefc;line-height:1.2}
        .home-event-sub{font-size:12px;color:#a29bc9;margin-top:2px}
        .home-event-divider{background:#3a3166}
        :global(:root[data-theme="light"]) .home-events{background:#fff;border-color:#e6e0f1}
        :global(:root[data-theme="light"]) .home-event-title{color:#241b38}
        :global(:root[data-theme="light"]) .home-event-sub{color:#766b8d}
        :global(:root[data-theme="light"]) .home-event-divider{background:#e6e0f1}
        :global(:root[data-theme="light"]) .home-event-half:hover,:global(:root[data-theme="light"]) .home-event-half:focus-visible{background:#f7f4fc}
      `}</style>

      {data && data.trending.length > 0 && (
        <section className="home-shelf-section home-trending">
          <div className="sechead"><div><span className="home-section-kicker">WHAT READERS ARE INTO</span><h2 className="h2">🔥 Trending now</h2></div><Link href="/discover?sort=most_read">See all</Link></div>
          <div className="shelf home-book-shelf">{data.trending.map((b) => <BookCard key={b.id} b={b} />)}</div>
        </section>
      )}

      {visibleReaderPicks.length > 0 && (
        <section className="home-shelf-section home-readers-picks">
          <div className="sechead"><div><span className="home-section-kicker">LOVED BY THE COMMUNITY</span><h2 className="h2">Readers’ picks</h2></div><Link href="/discover?sort=most_read">Explore</Link></div>
          <div className="shelf home-book-shelf">{visibleReaderPicks.map((b) => <BookCard key={b.id} b={b} />)}</div>
        </section>
      )}

      {romanceBooks.length > 0 && (
        <section className="home-shelf-section home-romance">
          <div className="sechead"><div><span className="home-section-kicker">LOVE, LONGING & EVERYTHING BETWEEN</span><h2 className="h2">Romance</h2></div><Link href="/discover?genre=romance">Explore romance</Link></div>
          <div className="shelf home-book-shelf">{romanceBooks.map((b) => <BookCard key={b.id} b={b} />)}</div>
        </section>
      )}

      {user && continueReading.length > 0 && (
        <section className="home-shelf-section home-continue-section">
          <div className="sechead"><div><span className="home-section-kicker">YOUR READING SPACE</span><h2 className="h2">Continue reading</h2></div><Link href="/library">Your library</Link></div>
          <div className="home-continue-panel">
            {continueReading.map((b) => (
              <Link key={b.id} href={b.chapter_id ? '/read/' + b.chapter_id : '/book/' + b.id} className="home-continue-card">
                <Cover b={b} />
                <div className="home-continue-details">
                  <h3>{formatBookTitle(b.title)}</h3>
                  <span className="home-continue-author">{b.author_name}</span>
                  <div className="home-continue-progress" role="progressbar" aria-label={'Reading progress for ' + b.title} aria-valuenow={Math.min(100, Math.max(0, Number(b.progress) || 0))} aria-valuemin="0" aria-valuemax="100">
                    <b style={{ width: Math.min(100, Math.max(0, Number(b.progress) || 0)) + '%' }} />
                  </div>
                  <div className="home-continue-meta"><span>{Math.round(Number(b.progress) || 0)}% read</span><span className="home-continue-action">Continue <span aria-hidden="true">→</span></span></div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {user && followedUpdates.length > 0 && (
        <section className="home-shelf-section">
          <div className="sechead"><div><span className="home-section-kicker">FROM YOUR FAVOURITE WRITERS</span><h2 className="h2">New chapters</h2></div><Link href="/profile">Following</Link></div>
          <div className="shelf home-book-shelf">
            {followedUpdates.map((chapter) => (
              <Link key={chapter.id} href={'/read/' + chapter.id} className="bcard">
                <Cover b={{ id: chapter.book_id, title: chapter.book_title, cover_url: chapter.cover_url, book_type: chapter.book_type, is_sample: chapter.is_sample, author_name: chapter.author_name }} />
                <div><h3>{formatBookTitle(chapter.book_title)}</h3><span className="sub">{chapter.author_name}</span><span className="sub">{chapter.title || 'New chapter'}</span></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {user && (
        <section className="home-shelf-section">
          <div className="sechead"><div><span className="home-section-kicker">A LITTLE MORE YOUR TASTE</span><h2 className="h2">Picked for you</h2></div><Link href="/discover">Explore all</Link></div>
          {picks.length > 0 ? <div className="shelf home-book-shelf">{picks.map((b) => <BookCard key={b.id} b={b} />)}</div> : <p className="muted">More recommendations will appear as stories are published.</p>}
        </section>
      )}

      {creatorBook && (
        <section className="creator-week home-creator-week" aria-label="Creator of the week">
          <span className="cr-badge">👑 Creator of the week</span>

          <div className="cr-id">
            <div className="cr-avatar">
              {creatorBook.author_avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={creatorBook.author_avatar} alt={creatorBook.author_name || 'Featured creator'} loading="lazy" decoding="async" />
              ) : (
                <span aria-hidden="true">{(creatorBook.author_name || 'P').trim().charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="cr-identity-copy">
              <h3>{creatorBook.author_name || 'Meet a Palixia creator'}</h3>
              <p>A writer worth knowing</p>
            </div>
          </div>

          <Link className="cr-story" href={'/book/' + creatorBook.id} aria-label={'Read ' + formatBookTitle(creatorBook.title)}>
            <div className="cr-cover">
              <Cover b={creatorBook} showTags={false} />
            </div>
            <div className="cr-meta">
              <small>Featured story</small>
              <h4>{formatBookTitle(creatorBook.title)}</h4>
              <p>{creatorBook.description || 'Discover this story on Palixia.'}</p>
              <span className="cr-read">Read story <span aria-hidden="true">→</span></span>
            </div>
          </Link>

          <Link className="cr-btn" href={creatorBook.author_username ? '/author/' + encodeURIComponent(creatorBook.author_username) : '/book/' + creatorBook.id}>
            Meet the creator <span aria-hidden="true">→</span>
          </Link>
        </section>
      )}

      {quickReads.length > 0 && (
        <section className="home-shelf-section home-quick-reads">
          <div className="sechead"><div><span className="home-section-kicker">A STORY FOR YOUR SPARE MOMENTS</span><h2 className="h2">Quick reads</h2></div><Link href="/discover?genre=short-stories">More short stories</Link></div>
          <div className="shelf home-book-shelf">{quickReads.map((b) => <BookCard key={b.id} b={b} />)}</div>
        </section>
      )}

      {featuredShelf.length > 0 && (
        <section className="home-shelf-section">
          <div className="sechead"><div><span className="home-section-kicker">SELECTED FOR DISCOVERY</span><h2 className="h2">Featured stories</h2></div><Link href="/discover">Explore</Link></div>
          <div className="shelf home-book-shelf">{featuredShelf.map((b) => <BookCard key={b.id} b={b} />)}</div>
        </section>
      )}

      {originals.length > 0 && (
        <section className="home-shelf-section palixia-originals">
          <div className="sechead"><div><span className="home-section-kicker">MADE AT PALIXIA</span><h2 className="h2">Palixia Originals</h2></div><Link href="/discover">Explore stories</Link></div>
          <div className="shelf home-book-shelf">{originals.map((b) => <BookCard key={b.id} b={b} badge="PALIXIA ORIGINAL" />)}</div>
        </section>
      )}

      {freshStories.length > 0 && (
        <section className="home-shelf-section">
          <div className="sechead"><div><span className="home-section-kicker">NEW TO THE SHELVES</span><h2 className="h2">Just released</h2></div><Link href="/discover?sort=newest">See all</Link></div>
          <div className="shelf home-book-shelf">{freshStories.map((b) => <BookCard key={b.id} b={b} />)}</div>
        </section>
      )}

      {genres.length > 0 && (
        <section className="home-shelf-section home-genres">
          <div className="sechead"><div><span className="home-section-kicker">FIND YOUR NEXT MOOD</span><h2 className="h2">Browse genres</h2></div><Link href="/categories">All genres</Link></div>
          <div className="genres">{genres.map((g) => <Link key={g.id} href={'/discover?genre=' + g.slug} className="gcard" style={genreStyle(g.slug)}>{g.name}</Link>)}</div>
        </section>
      )}
    </main>
  );
}
