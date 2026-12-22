import Link from 'next/link';
import Cover from '@/components/Cover';
import BookCard from '@/components/BookCard';
import PublishLink from '@/components/PublishLink';
import { genreStyle } from '@/lib/genres';
import PalixiaDaily from '@/components/PalixiaDaily';
import HomepagePromotionalBanners from '@/components/HomepagePromotionalBanners';
import PalixiaFridaysBanner from '@/components/PalixiaFridaysBanner';
import styles from '@/app/xmas.module.css';

export default function PwaHome({
  user, creatorBook, continueReading = [], followedUpdates = [], picks = [],
  recommendationNote = '', trending = [], freshStories = [], quickReads = [], originals = [], featured = [], genres = [],
}) {
  return (
    <div className="page pwa-home">
      <div className={styles.xmas} aria-label="Merry Christmas">
        <svg className={styles.lights} aria-hidden="true" viewBox="0 0 390 20">
          <path d="M0 2Q33 16 65 2T130 2T195 2T260 2T325 2T390 2" fill="none" stroke="#3f7a55" strokeWidth="1.5" />
          <g fill="#ff5a6e"><ellipse cx="33" cy="13" rx="4" ry="5.5" /><ellipse cx="228" cy="13" rx="4" ry="5.5" /></g>
          <g fill="#ffd166"><ellipse cx="98" cy="13" rx="4" ry="5.5" /><ellipse cx="293" cy="13" rx="4" ry="5.5" /></g>
          <g fill="#4ade9a"><ellipse cx="163" cy="13" rx="4" ry="5.5" /><ellipse cx="358" cy="13" rx="4" ry="5.5" /></g>
        </svg>
        <div className={styles.banner}>
          <div className={styles.title}>Merry Christmas</div>
          <div className={styles.sub}>🎄 Unwrap a new story on Palixia 🎁</div>
        </div>
        <div className={styles.snow} aria-hidden="true">
          <i style={{ left: '5%' }}>❄</i>
          <i style={{ left: '21%', animationDelay: '-4s' }}>❄</i>
          <i style={{ left: '37%', animationDelay: '-2s' }}>❄</i>
          <i style={{ left: '55%', animationDelay: '-6s' }}>❄</i>
          <i style={{ left: '73%', animationDelay: '-1s' }}>❄</i>
          <i style={{ left: '91%', animationDelay: '-5s' }}>❄</i>
        </div>
      </div>
      <section className="pwa-welcome">
        <span className="home-eyebrow">PALIXIA · YOUR READING SPACE</span>
        <h1 className="h1">{user ? 'Welcome back.' : 'Welcome to Palixia.'}</h1>
        <p className="fine">{user ? 'Your next favourite story is waiting.' : 'Find your next favourite story and explore independent voices.'}</p>
      </section>

      <HomepagePromotionalBanners />

      <section className="creator-week pwa-creator-week">
        <div className="creator-week-copy">
          <span className="home-eyebrow">CREATOR OF THE WEEK</span>
          {creatorBook ? (
            <>
              <h2 className="h2">{creatorBook.author_name || 'Meet a Palixia creator'}</h2>
              <p className="fine">Discover a story from the Palixia community.</p>
              <h3>{creatorBook.title}</h3>
              <p className="creator-week-description">{creatorBook.description || 'Discover this story on Palixia.'}</p>
              <Link className="btn small" href={'/book/' + creatorBook.id}>Read the book</Link>
            </>
          ) : (
            <>
              <h2 className="h2">Your story could be next.</h2>
              <p className="fine">Meet creators and discover stories from the Palixia community.</p>
              <PublishLink className="btn small">Publish your story</PublishLink>
            </>
          )}
        </div>
        {creatorBook && <Link className="creator-week-cover" href={'/book/' + creatorBook.id} aria-label={'Read ' + creatorBook.title}><Cover b={creatorBook} /></Link>}
      </section>

      {user && continueReading.length > 0 && (
        <section>
          <div className="sechead"><div><h2 className="h2">Continue Reading</h2><p className="fine">Pick up right where you stopped.</p></div><Link href="/library">Your library</Link></div>
          <div className="shelf">
            {continueReading.map((b) => (
              <Link key={b.id} href={b.chapter_id ? '/read/' + b.chapter_id : '/book/' + b.id} className="bcard continue-card">
                <Cover b={b} />
                <div><h3>{b.title}</h3><span className="sub">{b.author_name}</span><div className="progress"><b style={{ width: (b.progress || 0) + '%' }} /></div><span className="sub">{b.progress || 0}% read · Continue</span></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {user && followedUpdates.length > 0 && (
        <section>
          <div className="sechead"><div><h2 className="h2">New chapters from authors you follow</h2><p className="fine">Fresh updates from your favourite writers.</p></div><Link href="/library">Your library</Link></div>
          <div className="shelf">
            {followedUpdates.map((chapter) => (
              <Link key={chapter.id} href={'/read/' + chapter.id} className="bcard">
                <Cover b={{ id: chapter.book_id, title: chapter.book_title, cover_url: chapter.cover_url, book_type: chapter.book_type, is_sample: chapter.is_sample, author_name: chapter.author_name }} />
                <div><h3>{chapter.book_title}</h3><span className="sub">{chapter.author_name}</span><span className="sub">{chapter.title || 'New chapter'}</span><span className="sub">Read chapter →</span></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {user && (
        <section>
          <div className="sechead"><div><h2 className="h2">Picked for You</h2><p className="fine">{recommendationNote || 'Finding stories you might enjoy.'}</p></div><Link href="/discover">Explore all</Link></div>
          {picks.length > 0 ? <div className="shelf">{picks.map((b) => <BookCard key={b.id} b={b} />)}</div> : <p className="muted">More recommendations will appear as stories are published.</p>}
        </section>
      )}

      {trending.length > 0 && (
        <section><div className="sechead"><div><h2 className="h2">Trending Stories</h2><p className="fine">Popular with Palixia readers.</p></div><Link href="/discover?sort=most_read">See all</Link></div><div className="shelf">{trending.map((b) => <BookCard key={b.id} b={b} />)}</div></section>
      )}
 
      {freshStories.length > 0 && (
        <section>
          <div className="sechead"><div><h2 className="h2">Just Released</h2><p className="fine">Fresh stories and new chapters to discover.</p></div><Link href="/discover?sort=newest">See all</Link></div>
          <div className="shelf">{freshStories.map((b) => <BookCard key={b.id} b={b} />)}</div>
        </section>
      )}

      {quickReads.length > 0 && (
        <section>
          <div className="sechead"><div><h2 className="h2">Quick Reads</h2><p className="fine">Short stories you can enjoy in one sitting.</p></div><Link href="/discover?genre=short-stories">See all</Link></div>
          <div className="shelf">{quickReads.map((b) => <BookCard key={b.id} b={b} />)}</div>
        </section>
      )}

      {originals.length > 0 && (
        <section className="palixia-originals"><div className="sechead"><div><h2 className="h2">Palixia Originals</h2><p className="fine">Stories created by Palixia, made for our readers.</p></div><Link href="/discover">Explore stories</Link></div><div className="shelf">{originals.map((b) => <BookCard key={b.id} b={b} badge="PALIXIA ORIGINAL" />)}</div></section>
      )}

      {featured.length > 0 && (
        <section><div className="sechead"><div><h2 className="h2">Featured Stories</h2><p className="fine">Stories worth discovering.</p></div><Link href="/discover">Explore</Link></div><div className={styles.featuredWrap}><div className={styles.featuredSnow} aria-hidden="true"><i style={{ left: '8%' }}>❄</i><i style={{ left: '24%', animationDelay: '-3s' }}>❄</i><i style={{ left: '43%', animationDelay: '-5s' }}>❄</i><i style={{ left: '61%', animationDelay: '-1s' }}>❄</i><i style={{ left: '79%', animationDelay: '-4s' }}>❄</i><i style={{ left: '94%', animationDelay: '-2s' }}>❄</i></div><div className="featured">{featured.map((b) => <article className="fcard" key={b.id}><Link href={'/book/' + b.id} aria-label={'Open ' + b.title}><Cover b={b} /></Link><div><p className="mono">{b.genre_name || 'Story'}</p><h3>{b.title}</h3><p className="fine">by {b.author_name}</p><p>{b.description}</p><Link className="btn small" href={'/book/' + b.id}>Read story</Link></div></article>)}</div></div></section>
      )}

      {genres.length > 0 && (
        <section><div className="sechead"><div><h2 className="h2">Browse by Genre</h2><p className="fine">Choose the kind of story you're in the mood for.</p></div><Link href="/categories">All genres</Link></div><div className="genres">{genres.map((g) => <Link key={g.id} href={'/discover?genre=' + g.slug} className="gcard" style={genreStyle(g.slug)}>{g.name}</Link>)}</div></section>
      )}

      <section className="pwa-more">
        <div className="sechead"><div><h2 className="h2">More from Palixia</h2><p className="fine">Community updates, special features and new things to explore.</p></div></div>
        <PalixiaDaily />
        <PalixiaFridaysBanner />
        <div className="home-cta"><div><span className="home-eyebrow">MADE FOR STORYTELLERS</span><h2>Have a story to share?</h2><p>Publish for free and let readers around the world discover your work.</p></div><PublishLink className="btn">Start publishing</PublishLink></div>
      </section>
    </div>
  );
}
