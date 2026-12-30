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
        if (!error) setBanners((data || []).slice(0, 3));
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

  // The competition is the permanent first slide; the three existing promotions follow it.
  const slides = [{ id: 'palixia-january-short-story-competition', type: 'competition' }, ...banners];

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

  if (slides.length === 0) return null;

  const slide = slides[activeIndex] || slides[0];
  const move = (direction) => setActiveIndex((index) => (index + direction + slides.length) % slides.length);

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
      <div className="promo-banner-stage" aria-live="off" style={slide.type === 'competition' ? { aspectRatio: 'auto', minHeight: 342 } : undefined}>
        <div className="promo-banner-slide" key={slide.id}>
          {slide.type === 'competition' ? (
            <div style={{ position: 'relative', overflow: 'hidden', boxSizing: 'border-box', width: '100%', minHeight: 342, height: '100%', borderRadius: 24, background: 'linear-gradient(160deg,#4c1d95,#1c0845)', color: '#fff', fontFamily: 'system-ui,sans-serif', textAlign: 'left' }}>
              <svg aria-hidden="true" width="140" height="210" viewBox="194 0 140 210" style={{ position: 'absolute', right: 0, top: 0 }}>
                <circle cx="334" cy="0" r="120" fill="#5b14c9" />
                <circle cx="334" cy="0" r="80" fill="#8b3cf0" />
                <circle cx="334" cy="0" r="40" fill="#b98cff" />
                <circle cx="290" cy="156" r="6" fill="#14b5c4" />
                <circle cx="306" cy="190" r="4" fill="#d9368b" />
                <circle cx="268" cy="182" r="3" fill="#ffd76a" />
              </svg>
              <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 8, padding: '22px 22px 40px' }}>
                <div style={{ padding: '6px 12px', borderRadius: 8, background: '#f0a000', color: '#240b55', fontSize: 12, fontWeight: 800 }}>Opens 7 January</div>
                <h2 style={{ margin: '4px 0 0', maxWidth: 220, color: '#fff', font: "700 24px/1.25 'Noto Serif',Georgia,serif" }}>January Short Story Competition</h2>
                <div style={{ font: "700 76px/1.1 'Noto Serif',Georgia,serif", color: '#ffd76a' }}>$100 <span style={{ fontSize: 22, color: '#fff' }}>prize</span></div>
                <p style={{ margin: 0, fontSize: 14, color: '#e9e2ff' }}>1k–5k words · Closes 7 February</p>
                <Link href="/short-story-competition" style={{ boxSizing: 'border-box', display: 'block', width: '100%', marginTop: 8, padding: 15, borderRadius: 24, background: '#fff', color: '#240b55', fontSize: 15, fontWeight: 800, lineHeight: '18px', textAlign: 'center', textDecoration: 'none' }}>See details</Link>
              </div>
            </div>
          ) : (
            <img src={slide.image_url} alt={slide.alt_text || 'Palixia promotion'} loading={activeIndex === 0 ? 'eager' : 'lazy'} decoding="async" />
          )}
        </div>
      </div>
      <div className="promo-banner-dots" role="group" aria-label="Choose promotion slide" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8, padding: '10px 0 12px' }}>
        {slides.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-label={index === 0 ? 'January Short Story Competition' : 'Promotion ' + (index + 1)}
            aria-pressed={index === activeIndex}
            onClick={() => setActiveIndex(index)}
            style={{ width: 8, height: 8, minWidth: 8, minHeight: 8, padding: 0, border: 0, borderRadius: 999, background: index === activeIndex ? 'var(--accent)' : 'var(--muted)', opacity: index === activeIndex ? 1 : .45, cursor: 'pointer' }}
          />
        ))}
      </div>
    </section>
  );
}
