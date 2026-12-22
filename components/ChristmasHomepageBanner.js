'use client';

import styles from './ChristmasHomepageBanner.module.css';

const snowflakes = Array.from({ length: 12 }, (_, index) => index);

function Ornament({ side }) {
  return (
    <svg className={styles.ornament} viewBox="0 0 74 112" aria-hidden="true">
      <path d="M37 0v17" />
      <path d="M29 17h16" />
      <path d="M37 17c-19 0-28 13-28 31 0 23 13 39 28 48 15-9 28-25 28-48 0-18-9-31-28-31Z" />
      <path d="M18 43c11 8 27 8 38 0M20 66c10 7 24 7 34 0" />
      <circle cx="37" cy="48" r="5" />
      <path d="M37 96v12" />
    </svg>
  );
}

export default function ChristmasHomepageBanner() {
  return (
    <section className={styles.banner} aria-label="Christmas greeting from Palixia">
      <div className={styles.snow} aria-hidden="true">
        {snowflakes.map((flake) => <span key={flake} />)}
      </div>
      <Ornament side="left" />
      <div className={styles.copy}>
        <span className={styles.eyebrow}>SEASON’S GREETINGS</span>
        <h2>Merry Christmas</h2>
        <p>From all of us at Palixia</p>
      </div>
      <Ornament side="right" />
    </section>
  );
}
