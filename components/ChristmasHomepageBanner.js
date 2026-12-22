'use client';

import styles from './ChristmasHomepageBanner.module.css';

export default function ChristmasHomepageBanner() {
  return (
    <section className={styles.pxXmas} aria-label="Christmas at Palixia">
      <svg className={styles.pxLeft} viewBox="0 0 70 78" aria-hidden="true">
        <defs>
          <radialGradient id="pxT" cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#c9fbff" />
            <stop offset=".45" stopColor="#14b8c4" />
            <stop offset="1" stopColor="#055a66" />
          </radialGradient>
          <radialGradient id="pxL" cx=".35" cy=".3" r=".8">
            <stop offset="0" stopColor="#f4efff" />
            <stop offset=".45" stopColor="#a78bfa" />
            <stop offset="1" stopColor="#4c1d95" />
          </radialGradient>
        </defs>
        <path d="M24 0V20M52 0V8" stroke="#d9ccff" />
        <g fill="#000" opacity=".22">
          <circle cx="27" cy="37" r="13" /><circle cx="55" cy="21" r="9" />
        </g>
        <g fill="#e9e4ff">
          <rect x="21" y="17" width="6" height="5" />
          <rect x="49" y="5" width="6" height="5" />
        </g>
        <circle cx="24" cy="33" r="13" fill="url(#pxT)" />
        <circle cx="52" cy="17" r="9" fill="url(#pxL)" />
        <g fill="#fff" opacity=".85">
          <circle cx="19" cy="28" r="2.5" /><circle cx="49" cy="14" r="1.8" />
        </g>
      </svg>

      <svg className={styles.pxRight} viewBox="292 0 70 78" aria-hidden="true">
        <path d="M338 0V22M310 0V9" stroke="#d9ccff" />
        <g fill="#000" opacity=".22">
          <circle cx="341" cy="39" r="13" /><circle cx="313" cy="22" r="9" />
        </g>
        <g fill="#e9e4ff">
          <rect x="335" y="19" width="6" height="5" />
          <rect x="307" y="6" width="6" height="5" />
        </g>
        <circle cx="338" cy="35" r="13" fill="url(#pxL)" />
        <circle cx="310" cy="18" r="9" fill="url(#pxT)" />
        <g fill="#fff" opacity=".85">
          <circle cx="333" cy="30" r="2.5" /><circle cx="307" cy="15" r="1.8" />
        </g>
      </svg>

      <div className={styles.pxTitle}>Merry Christmas</div>
      <div className={styles.pxSub}>from all of us at Palixia</div>
      <i className={styles.flake} style={{ left: '6%' }}>❄</i>
      <i className={styles.flake} style={{ left: '22%', animationDelay: '-3s' }}>❄</i>
      <i className={styles.flake} style={{ left: '78%', animationDelay: '-1s' }}>❄</i>
      <i className={styles.flake} style={{ left: '93%', animationDelay: '-4s' }}>❄</i>
    </section>
  );
}
