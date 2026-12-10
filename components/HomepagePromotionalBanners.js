'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import PublishLink from '@/components/PublishLink';

const PROMOTIONS = [
  {
    eyebrow: 'PALIXIA JANUARY CHALLENGE',
    title: <>One story.<br /><em>A world of possibilities.</em></>,
    description: <>Open to writers worldwide. Enter the January Short Story Competition for a chance to win <strong>$100.</strong></>,
    action: 'VIEW DETAILS',
    href: '/community',
    theme: 'competition',
  },
  {
    eyebrow: 'FIND YOUR NEXT READ',
    title: <>New stories.<br /><em>New worlds.</em></>,
    description: <>Discover original fiction from independent writers around the world.</>,
    action: 'EXPLORE STORIES',
    href: '/discover',
    theme: 'discover',
  },
  {
    eyebrow: 'YOUR STORY BELONGS HERE',
    title: <>Write it.<br /><em>Share it.</em></>,
    description: <>Publish for free, keep your rights, and connect with readers on Palixia.</>,
    action: 'PUBLISH YOUR STORY',
    href: '/publish',
    theme: 'publish',
  },
];

export default function HomepagePromotionalBanners() {
  const carouselRef = useRef(null);
  const timerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const goTo = (nextIndex) => {
    const next = (nextIndex + PROMOTIONS.length) % PROMOTIONS.length;
    const carousel = carouselRef.current;
    const slide = carousel?.children[next];
    if (!carousel || !slide) return;
    carousel.scrollTo({
      left: slide.offsetLeft - (carousel.clientWidth - slide.offsetWidth) / 2,
      behavior: 'smooth',
    });
    setActiveIndex(next);
  };

  useEffect(() => {
    const carousel = carouselRef.current;
    if (!carousel) return undefined;
    let frame = 0;
    const syncActive = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const center = carousel.scrollLeft + carousel.clientWidth / 2;
        let closest = 0;
        let distance = Infinity;
        Array.from(carousel.children).forEach((slide, index) => {
          const current = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - center);
          if (current < distance) {
            distance = current;
            closest = index;
          }
        });
        setActiveIndex(closest);
      });
    };
    carousel.addEventListener('scroll', syncActive, { passive: true });
    return () => {
      carousel.removeEventListener('scroll', syncActive);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (paused) return undefined;
    timerRef.current = window.setInterval(() => {
      setActiveIndex((current) => {
        const next = (current + 1) % PROMOTIONS.length;
        const carousel = carouselRef.current;
        const slide = carousel?.children[next];
        if (carousel && slide) {
          carousel.scrollTo({
            left: slide.offsetLeft - (carousel.clientWidth - slide.offsetWidth) / 2,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 5000);
    return () => window.clearInterval(timerRef.current);
  }, [paused]);

  return (
    <section
      className="promo-banner-carousel palixia-promo-carousel"
      aria-label="Palixia highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      <div className="palixia-promo-track" ref={carouselRef}>
        {PROMOTIONS.map((promotion) => (
          <article className={`palixia-promo-card ${promotion.theme}`} key={promotion.theme}>
            <span className="palixia-promo-eyebrow">{promotion.eyebrow}</span>
            <h2>{promotion.title}</h2>
            <p>{promotion.description}</p>
            {promotion.theme === 'publish'
              ? <PublishLink className="palixia-promo-button">{promotion.action}</PublishLink>
              : <Link className="palixia-promo-button" href={promotion.href}>{promotion.action}</Link>}
          </article>
        ))}
      </div>
      <div className="palixia-promo-dots" aria-label="Choose a highlight">
        {PROMOTIONS.map((promotion, index) => (
          <button
            key={promotion.theme}
            type="button"
            className={index === activeIndex ? 'active' : ''}
            aria-label={`Show highlight ${index + 1}: ${promotion.eyebrow}`}
            aria-current={index === activeIndex ? 'true' : undefined}
            onClick={() => goTo(index)}
          />
        ))}
      </div>
    </section>
  );
}
