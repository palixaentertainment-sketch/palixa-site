import Link from 'next/link';

export const BRAND_NAME = 'Palixia';

function ChristmasHat() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 44 38"
      style={{ position: 'absolute', width: '2.1rem', height: '1.8rem', left: '0.45rem', top: '-0.85rem', zIndex: 2, overflow: 'visible', pointerEvents: 'none' }}
    >
      <path d="M5 29 C5 16 12 5 27 2 C34 9 39 18 39 25 Z" fill="#d9232e" />
      <path d="M27 2 C34 9 39 18 39 25 L28 28 C29 17 27 8 27 2Z" fill="#b71928" />
      <rect x="2" y="24" width="39" height="10" rx="5" transform="rotate(-13 21 29)" fill="#fff" stroke="#ddd9e8" strokeWidth="1" />
      <circle cx="27" cy="2.5" r="4.5" fill="#fff" stroke="#ddd9e8" strokeWidth="1" />
    </svg>
  );
}

export default function Logo({ size = 'header', href = '/' }) {
  const image = (
    <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <img
        className={'logo-img logo-' + size}
        src="/brand/palixia-logo-clean.svg"
        alt={href ? '' : BRAND_NAME}
        aria-hidden={href ? 'true' : undefined}
        width="160"
        height="64"
        style={{ display: 'block', objectFit: 'contain' }}
      />
      <ChristmasHat />
    </span>
  );
  if (!href) return image;
  return (
    <Link href={href} className="logo-link" aria-label={BRAND_NAME + ' home'}>
      {image}
    </Link>
  );
}
