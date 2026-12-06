import Link from 'next/link';
import Cover from '@/components/Cover';
import { fmtNum } from '@/lib/format';

// Real cover first, then title, author, one genre tag and the read count.
// Cover already shows the ONGOING / COMPLETED label from story_status.
export default function WpBookCard({ b, badge }) {
  const hasReads = b.reads !== undefined && b.reads !== null;
  const reads = Number(b.reads) || 0;
  return (
    <Link href={'/book/' + b.id} className="wp-card">
      <div className="wp-cover">
        <Cover b={b} />
        {badge && <span className="wp-badge">{badge}</span>}
      </div>
      <h3>{b.title}</h3>
      {b.author_name && <span className="wp-author">{b.author_name}</span>}
      <div className="wp-foot">
        {b.genre_name && <span className="wp-genre">{b.genre_name}</span>}
        {hasReads && <span className="wp-reads">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
          <span>{fmtNum(reads)}</span>
          <span className="wp-sr"> reads</span>
        </span>}
      </div>
    </Link>
  );
}
