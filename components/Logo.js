import Link from 'next/link';

export const BRAND_NAME = 'Palixia';

export default function Logo({ size = 'header', href = '/' }) {
  const image = (
    <img
      className={'logo-img logo-' + size}
      src="/brand/palixia-december.png"
      alt={href ? '' : BRAND_NAME}
      aria-hidden={href ? 'true' : undefined}
      width="768"
      height="768"
      style={{ display: 'block', width: 'auto', height: size === 'header' ? '3.5rem' : size === 'auth' ? '5rem' : '2.8rem', objectFit: 'contain' }}
    />
  );
  if (!href) return image;
  return (
    <Link href={href} className="logo-link" aria-label={BRAND_NAME + ' home'}>
      {image}
    </Link>
  );
}
