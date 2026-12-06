import Link from 'next/link';

// A horizontally scrolling row of books with a title, an optional note and a "see all" link.
export default function WpShelf({ title, note, href, linkLabel = 'See all', children }) {
  return (
    <section className="wp-shelf">
      <div className="wp-shelf-head">
        <div>
          <h2>{title}</h2>
          {note && <p>{note}</p>}
        </div>
        {href && <Link href={href}>{linkLabel}</Link>}
      </div>
      <div className="wp-row">{children}</div>
    </section>
  );
}
