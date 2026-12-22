'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './Logo.module.css';

export const BRAND_NAME = 'Palixia';

export default function Logo({ size = 'header', href = '/' }) {
  const pathname = usePathname();
  const showChristmasHat = pathname === '/' && size === 'header';
  const image = (
    <img
      className={'logo-img logo-' + size}
      src="/brand/palixia-logo-clean.svg"
      alt={href ? '' : BRAND_NAME}
      aria-hidden={href ? 'true' : undefined}
      width="160"
      height="64"
      style={{ display: 'block', objectFit: 'contain' }}
    />
  );
  if (!href) return image;
  return (
    <span className={showChristmasHat ? styles.homeLogoWrap : undefined}>
      <Link href={href} className="logo-link" aria-label={BRAND_NAME + ' home'}>
        {image}
      </Link>
      {showChristmasHat && (
        <svg className={styles.hat} aria-hidden="true" viewBox="0 0 26 22">
          <path d="M3 16C5 5 14 1 23 9L18 10L19 16Z" fill="#c4213f" />
          <rect x="1" y="15" width="21" height="5" rx="2.5" fill="#fff" />
          <circle cx="22" cy="10" r="3" fill="#fff" />
        </svg>
      )}
    </span>
  );
}
