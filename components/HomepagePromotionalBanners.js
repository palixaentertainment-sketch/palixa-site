'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase, configured } from '@/lib/supabase';
import Logo from '@/components/Logo';

const COMPETITION_SLIDE = {
  id: 'palixia-january-short-story-competition-2027',
  link_url: '/short-story-competition',
  alt_text: 'Palixia January Short Story Competition — opens 7 January 2027, $100 prize',
  isCompetition: true,
};

export default function HomepagePromotionalBanners() {
  const [banners, setBanners] = useState([]);
  const [seconds, setSeconds] = useState(8);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [touchStart, setTouchStart] = useState(null);
  const competitionActive = Date.now() < new Date('2027-02-08T00:00:00+01:00').getTime();
  const slides = competitionActive ? [...banners, COMPETITION_SLIDE] : banners;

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

  // Only the visible banner is fetched. Downloading every slide up front
  // competed with book covers and reader content on mobile connections.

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

  const banner = slides[activeIndex] || slides[0];
  const move = (direction) => setActiveIndex((index) => (index + direction + slides.length) % slides.length);
  const content = banner.isCompetition ? (
    <div className="promo-competition-banner">
      <div className="promo-competition-main">
        <Logo href={null} size="header" />
        <p className="promo-competition-kicker">JANUARY 2027</p>
        <h2>Short Story<br />Competition</h2>
        <p className="promo-competition-line">One original story. A $100 prize.</p>
        <Link className="promo-competition-cta" href="/short-story-competition">
          Read the rules <span aria-hidden="true">→</span>
        </Link>
      </div>
      <div className="promo-competition-prize" aria-label="100 US dollar prize">
        <span>WIN</span>
        <strong>$100</strong>
        <small>PRIZE</small>
      </div>
      <style>{`
        .promo-competition-banner {
          width:100%; height:100%; min-height:0; box-sizing:border-box;
          display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center;
          gap:clamp(.5rem,3vw,2.5rem); padding:clamp(.8rem,4.2vw,2.8rem);
          overflow:hidden; color:#fff;
          background:radial-gradient(ellipse at 82% 22%,rgba(190,155,255,.2),transparent 38%),linear-gradient(112deg,#1b0d31 0%,#35145d 58%,#512887 100%);
        }
        .promo-competition-main { min-width:0; display:flex; flex-direction:column; align-items:flex-start; }
        .promo-competition-main .logo-img { width:clamp(76px,12vw,132px); height:auto; max-height:42px; object-position:left center; filter:brightness(0) invert(1); }
        .promo-competition-kicker { margin:clamp(.45rem,1.6vw,1rem) 0 .3rem; color:#d7c2f4; font-size:clamp(.52rem,1.15vw,.72rem); font-weight:750; letter-spacing:.16em; }
        .promo-competition-main h2 { margin:0; color:#fff; font-family:var(--read); font-size:clamp(1.2rem,4.4vw,3.35rem); line-height:1.02; letter-spacing:-.04em; font-weight:650; }
        .promo-competition-line { margin:clamp(.35rem,1.2vw,.8rem) 0 0; color:#e8def4; font-size:clamp(.58rem,1.45vw,.95rem); line-height:1.35; }
        .promo-competition-cta { display:inline-flex; min-height:36px; align-items:center; justify-content:center; gap:.65rem; margin-top:clamp(.45rem,1.7vw,1rem); padding:.45rem clamp(.65rem,1.6vw,1rem); border-radius:7px; background:#fff; color:#291341; text-decoration:none; font-size:clamp(.62rem,1.25vw,.82rem); font-weight:750; transition:transform .18s ease,background .18s ease; }
        .promo-competition-cta:hover { transform:translateY(-2px); background:#f0e8fb; }
        .promo-competition-cta:focus-visible { outline:3px solid #d8c1ff; outline-offset:3px; }
        .promo-competition-prize { display:flex; flex-direction:column; align-items:center; justify-content:center; width:clamp(74px,19vw,220px); aspect-ratio:1; border:1px solid rgba(255,255,255,.25); border-radius:50%; background:rgba(255,255,255,.055); box-shadow:inset 0 0 0 8px rgba(255,255,255,.025); }
        .promo-competition-prize span,.promo-competition-prize small { color:#d8c1ff; font-size:clamp(.48rem,1vw,.7rem); font-weight:800; letter-spacing:.2em; }
        .promo-competition-prize strong { color:#fff; font-family:var(--read); font-size:clamp(1.35rem,5vw,3.7rem); line-height:1.08; letter-spacing:-.06em; }
        @media(max-width:38rem) {
          .promo-competition-banner { gap:.4rem; padding:.75rem; }
          .promo-competition-main .logo-img { width:76px; max-height:25px; }
          .promo-competition-kicker { margin:.4rem 0 .25rem; font-size:.5rem; }
          .promo-competition-main h2 { font-size:clamp(1.12rem,5vw,1.55rem); }
          .promo-competition-line { font-size:.59rem; margin-top:.35rem; }
          .promo-competition-cta { min-height:30px; margin-top:.45rem; padding:.35rem .55rem; font-size:.59rem; }
          .promo-competition-prize { width:clamp(68px,22vw,92px); }
          .promo-competition-prize strong { font-size:1.45rem; }
          .promo-competition-prize span,.promo-competition-prize small { font-size:.45rem; }
        }
        @media(prefers-reduced-motion:reduce) { .promo-competition-cta { transition:none; } }
      `}</style>
    </div>
  ) : (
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
          {banner.isCompetition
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
