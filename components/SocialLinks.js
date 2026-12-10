'use client';

const SOCIALS = [
  {
    name: 'X',
    href: 'https://x.com/PALIXIANOVEL',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 13.9 4.9 22H1.8l7.3-8.4L1.3 2h6.5l4.5 7.5L18.9 2Zm-1.1 17.8h1.7L6.8 4.1H5L17.8 19.8Z" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'TikTok',
    href: 'https://www.tiktok.com/@startxwyh0q?_r=1&_t=ZS-9AQroHHFCYm',
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M13.2 2h3.1c.2 2.1 1.4 3.8 3.7 4.2v3.1a9 9 0 0 1-3.7-1.2v6.6a6.3 6.3 0 1 1-6.3-6.3c.4 0 .8 0 1.2.1v3.3a3 3 0 1 0 1.9 2.9V2Z" fill="#25F4EE" transform="translate(-.7 .2)" />
        <path d="M13.2 2h3.1c.2 2.1 1.4 3.8 3.7 4.2v3.1a9 9 0 0 1-3.7-1.2v6.6a6.3 6.3 0 1 1-6.3-6.3c.4 0 .8 0 1.2.1v3.3a3 3 0 1 0 1.9 2.9V2Z" fill="#FE2C55" transform="translate(.45 -.15)" />
        <path d="M13.2 2h3.1c.2 2.1 1.4 3.8 3.7 4.2v3.1a9 9 0 0 1-3.7-1.2v6.6a6.3 6.3 0 1 1-6.3-6.3c.4 0 .8 0 1.2.1v3.3a3 3 0 1 0 1.9 2.9V2Z" fill="#FFFFFF" />
      </svg>
    ),
  },
];

export default function SocialLinks({ compact = false }) {
  return (
    <div className={compact ? 'social-links social-links-compact' : 'social-links'} aria-label="Palixia social media">
      {SOCIALS.map((social) => (
        <a
          key={social.name}
          className="social-link"
          href={social.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={'Follow Palixia on ' + social.name}
          title={'Palixia on ' + social.name}
        >
          {social.icon}
          {!compact && <span>{social.name}</span>}
        </a>
      ))}
    </div>
  );
}
