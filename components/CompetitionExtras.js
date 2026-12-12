'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const OPEN_DATE = new Date(2027, 0, 7);

export default function CompetitionExtras() {
  const [days, setDays] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      const diff = Math.ceil((new Date(2027, 0, 7) - now) / 86400000);
      setIsOpen(diff <= 0);
      setDays(Math.max(0, diff));
    };
    updateCountdown();
    const interval = window.setInterval(updateCountdown, 60 * 60 * 1000);

    const hero = document.getElementById('competition-top');
    const entry = document.getElementById('how-to-enter');
    if (!hero || !entry || !('IntersectionObserver' in window)) {
      return () => window.clearInterval(interval);
    }

    let heroGone = false;
    let atEntry = false;
    const updateSticky = () => setStickyVisible(heroGone && !atEntry);
    const heroObserver = new IntersectionObserver(([item]) => {
      heroGone = !item.isIntersecting;
      updateSticky();
    });
    const entryObserver = new IntersectionObserver(([item]) => {
      atEntry = item.isIntersecting;
      updateSticky();
    }, { threshold: 0.2 });
    heroObserver.observe(hero);
    entryObserver.observe(entry);

    return () => {
      window.clearInterval(interval);
      heroObserver.disconnect();
      entryObserver.disconnect();
    };
  }, []);

  return (
    <>
      <section className="competition-countdown" aria-live="polite">
        <span className="competition-countdown-number">{isOpen ? '✓' : days === null ? '—' : days}</span>
        <span>
          <strong>{isOpen ? 'Submissions are open' : 'Days until submissions open'}</strong>
          <small>{isOpen ? 'Publish your entry on Palixia' : '7 January 2027'}</small>
        </span>
      </section>
      <div className={`competition-sticky${stickyVisible ? ' is-visible' : ''}`} aria-hidden={!stickyVisible}>
        <div><strong>$100 Short Story Prize</strong><span>Open to writers worldwide</span></div>
        <Link href="/signup" tabIndex={stickyVisible ? 0 : -1}>Enter now</Link>
      </div>
    </>
  );
}
