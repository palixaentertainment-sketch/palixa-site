'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';

export default function HomepagePromotionalBanners() {
  const [banners, setBanners] = useState([]);
  const [seconds, setSeconds] = useState(8);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchStart, setTouchStart] = useState(null);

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

  // Preload promotional images so rotation does not interrupt the visible page.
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
    setActiveIndex((index) => Math.min(index, banners.length - 1));
  }, [banners.length]);

  useEffect(() => {
    if (banners.length < 2 || paused) return undefined;
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % banners.length);
    }, seconds * 1000);
    return () => window.clearInterval(timer);
  }, [banners.length, seconds, paused]);

  if (banners.length === 0) return null;

  const banner = banners[activeIndex] || banners[0];
  const move = (direction) => setActiveIndex((index) => (index + direction + banners.length) % banners.length);
  const content = (
    <img src={banner.image_url} alt={banner.alt_text || 'Palixia promotion'} loading="eager" fetchPriority="high" decoding="async" />
  );
  const bannerLink = banner.link_url;
  const isInternalLink = bannerLink && bannerLink.startsWith('/') && !bannerLink.startsWith('//');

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
          {isInternalLink
            ? <Link className="promo-banner-image-link" href={banner.link_url} aria-label={banner.alt_text || 'Open Palixia promotion'}>{content}</Link>
            : bannerLink
              ? <a className="promo-banner-image-link" href={banner.link_url} aria-label={banner.alt_text || 'Open Palixia promotion'}>{content}</a>
              : content}
        </div>
      </div>
    </section>
  );
}
