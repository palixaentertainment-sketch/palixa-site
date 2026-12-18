import Link from 'next/link';
import Cover from '@/components/Cover';
import { formatBookTitle } from '@/lib/format';

export default function BookCard({ b, badge, rank }) {
  const storyStatus = ['ongoing', 'completed', 'hiatus'].includes(b.story_status)
    ? b.story_status
    : null;
  const storyStatusLabel = storyStatus === 'completed'
    ? 'Completed'
    : storyStatus === 'hiatus'
      ? 'On hiatus'
      : 'Ongoing';

  return (
    <Link href={'/book/' + b.id} className="bcard reader-book-card">
      <div className="reader-book-cover">
        <Cover b={b} />
        {rank != null && <span className={'rank-badge' + (rank <= 3 ? ' r' + rank : '')} aria-label={'Rank ' + rank}>{rank}</span>}
        {badge && <span className="reader-book-badge">{badge}</span>}
      </div>
      <div className="reader-book-info">
        <h3>{formatBookTitle(b.title)}</h3>
        {b.author_name && <span className="sub reader-book-author">{b.author_name}</span>}
        {b.genre_name && <span className="reader-book-genre">{b.genre_name}</span>}
        {storyStatus && <span className={'reader-book-status story-badge ' + storyStatus}>{storyStatusLabel}</span>}
      </div>
    </Link>
  );
}
