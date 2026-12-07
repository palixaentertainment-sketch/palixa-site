'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';

export default function HomepagePromotionalBanners() {
  const [banners, setBanners] = useState([]);
  const [seconds, setSeconds] = useState(8);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchStart, setTouchStart] = useState(null);

  const slides = useMemo(
    () => [...banners, { id: 'palixia-wrapped-2026', kind: 'wrapped' }],
    [banners]
  );

  useEffect(() => {
    let cancelled = false;
    if (!configured) return () => { cancelled = true; };
    supabase.from('homepage_banners').select('id,image_url,alt_text,link_url').eq('is_active', true).not('image_url', 'is', null).order('sort_order', { ascending: true }).order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (!error) setBanners(data || []);
      });
    const settingsTimer = window.setTimeout(() => {
      supabase.from('homepage_banner_settings').select('display_seconds').eq('id', true).maybeSingle()
        .then(({ data, error }) => {
          if (!cancelled && !error && data?.display_seconds) {
            const configuredSeconds = Number(data.display_seconds);
            if (Number.isFinite(configuredSeconds)) setSeconds(Math.min(30, Math.max(8, configuredSeconds)));
          }
        });
    }, 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(settingsTimer);
    };
  }, []);

  // Fetch every promotional image before it becomes the active slide. This keeps
  // image decoding/network work from interrupting the visible page during rotation.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    banners.forEach((item) => {
      if (!item?.image_url) return;
      const image = new window.Image();
      image.decoding = 'async';
      image.src = item.image_url;
    });
  }, [banners]);

  useEffect(() => {
    setActiveIndex((index) => Math.min(index, slides.length - 1));
  }, [slides.length]);

  useEffect(() => {
    if (slides.length < 2 || paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % slides.length);
    }, seconds * 1000);
    return () => window.clearInterval(timer);
  }, [slides.length, seconds, paused]);

  const banner = slides[activeIndex] || slides[0];
  const move = (direction) => setActiveIndex((index) => (index + direction + slides.length) % slides.length);
  const content = banner.kind === 'wrapped' ? (
    <Link className="wrapped-home-banner promo-banner-wrapped-slide" href="/wrapped" aria-label="Open your personal Palixia Wrapped 2026">
      <div className="wrapped-home-copy">
        <span className="wrapped-home-eyebrow">PALIXIA WRAPPED · 2026</span>
        <h2>Your year in stories.</h2>
        <p>See the books, chapters and authors that shaped your reading year on Palixia.</p>
        <span className="wrapped-home-button">Open your Wrap <span aria-hidden="true">→</span></span>
      </div>
      <span className="wrapped-home-orbit" aria-hidden="true">✧</span>
    </Link>
  ) : (
    <img src={banner.image_url} alt={banner.alt_text || 'Palixia promotion'} loading="eager" fetchPriority="high" decoding="async" />
  );

  const bannerLink = banner.kind !== 'wrapped' && banner.link_url;
  const isInternalLink = bannerLink && banner.link_url.startsWith('/') && !banner.link_url.startsWith('//');

  return (
    <section
      className="promo-banner-carousel"
      aria-label="Palixia promotions"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onTouchStart={(event) => setTouchStart(event.touches[0].clientX)}
      onTouchEnd={(event) => {
        if (touchStart === null) return;
        const distance = event.changedTouches[0].clientX - touchStart;
        if (Math.abs(distance) > 45) move(distance < 0 ? 1 : -1);
        setTouchStart(null);
      }}
    >
      <div className="promo-banner-stage" aria-live="off">
        <div className="promo-banner-slide" key={banner.id}>
          {banner.kind === 'wrapped'
            ? content
            : isInternalLink
              ? <Link className="promo-banner-image-link" href={banner.link_url} aria-label={banner.alt_text || 'Open Palixia promotion'}>{content}</Link>
              : bannerLink
                ? <a className="promo-banner-image-link" href={banner.link_url} aria-label={banner.alt_text || 'Open Palixia promotion'}>{content}</a>
                : content}
        </div>
      </div>
    </section>
  );
}
