'use client';

import styles from './ChristmasHomepageBanner.module.css';

const flakes = [0, 1, 2, 3, 4, 5];

function Garland() {
  return (
    <svg className={styles.garland} viewBox="0 0 520 42" preserveAspectRatio="none" aria-hidden="true">
      <path d="M-8 4 C65 48 115 -2 185 20 S305 43 370 16 S470 -2 528 20" fill="none" stroke="#27784b" strokeWidth="5" strokeLinecap="round" />
      <path d="M-8 4 C65 48 115 -2 185 20 S305 43 370 16 S470 -2 528 20" fill="none" stroke="#65a879" strokeWidth="1.5" strokeLinecap="round" />
      <g stroke="#e9d9a5" strokeWidth="1.4"><path d="M48 18v6M124 12v6M205 22v6M288 28v6M374 15v6M456 8v6" /></g>
      <g>
        <circle cx="48" cy="27" r="4.5" fill="#f29bb3" /><circle cx="124" cy="21" r="4.5" fill="#f2d36d" />
        <circle cx="205" cy="31" r="4.5" fill="#a9e2c5" /><circle cx="288" cy="37" r="4.5" fill="#f29bb3" />
        <circle cx="374" cy="24" r="4.5" fill="#f2d36d" /><circle cx="456" cy="17" r="4.5" fill="#a9e2c5" />
      </g>
    </svg>
  );
}

export default function ChristmasHomepageBanner() {
  return (
    <section className={styles.xmas} aria-label="Christmas at Palixia">
      <Garland />
      <div className={styles.message}>
        <span className={styles.kicker}>SEASON’S GREETINGS</span>
        <h2>Merry Christmas</h2>
        <p>🎄 Unwrap a new story on Palixia 🎁</p>
      </div>
    </section>
  );
}

export function ChristmasFeaturedSnow() {
  return <div className={styles.featuredSnow} aria-hidden="true">{flakes.map((flake) => <span key={flake} />)}</div>;
}
