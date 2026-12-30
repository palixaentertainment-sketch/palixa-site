'use client';

import { useEffect, useRef } from 'react';
import styles from './ChristmasHomepageBanner.module.css';

export default function ChristmasHomepageBanner() {
  const boxRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;

    const canvas = box.querySelector('canvas');
    const x = canvas?.getContext('2d');
    if (!x) return;

    let W, H, rockets = [], sparks = [], wait = 0, visible = true, last = 0;
    let rafId;
    const colors = ['#5b14c9', '#8b3cf0', '#b98cff', '#d9368b', '#f0a000', '#14b5c4'];

    const now = new Date();
    if (now.getFullYear() === 2027 && now.getMonth() === 0 && now.getDate() <= 7) {
      if (titleRef.current) titleRef.current.textContent = 'Happy New Year 2027';
    }

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    function size() {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      W = box.clientWidth;
      H = box.clientHeight;
      canvas.width = W * d;
      canvas.height = H * d;
      x.setTransform(d, 0, 0, d, 0, 0);
    }

    function launch() {
      const side = Math.random() < 0.5;
      rockets.push({
        x: W * (side ? 0.05 + Math.random() * 0.3 : 0.65 + Math.random() * 0.3),
        y: H,
        ty: H * (0.2 + Math.random() * 0.4),
        col: colors[Math.random() * colors.length | 0],
      });
    }

    function burst(r) {
      for (let i = 0; i < 46; i++) {
        const a = Math.PI * 2 * i / 46;
        const s = Math.random() * 1.8 + 0.5;
        sparks.push({
          x: r.x, y: r.y,
          vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: 1, fade: 0.014 + Math.random() * 0.012, col: r.col,
        });
      }
    }

    function line(x1, y1, x2, y2, col, a) {
      x.globalAlpha = a;
      x.strokeStyle = col;
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(x1, y1);
      x.lineTo(x2, y2);
      x.stroke();
    }

    function frame(t) {
      if (!box.isConnected) return;
      rafId = requestAnimationFrame(frame);
      if (!visible) {
        last = t;
        return;
      }
      const k = Math.min((t - last) / 16.7 || 1, 3);
      last = t;

      x.globalCompositeOperation = 'destination-out';
      x.globalAlpha = 1;
      x.fillStyle = 'rgba(0,0,0,' + Math.min(0.2 * k, 1) + ')';
      x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'source-over';
      x.lineCap = 'round';

      wait -= k;
      if (wait <= 0) {
        launch();
        if (Math.random() < 0.35) launch();
        wait = 26 + Math.random() * 28;
      }

      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i], py = r.y;
        r.y -= 2.6 * k;
        line(r.x, py, r.x, r.y, r.col, 1);
        if (r.y <= r.ty) {
          burst(r);
          rockets.splice(i, 1);
        }
      }

      for (let j = sparks.length - 1; j >= 0; j--) {
        const p = sparks[j], ox = p.x, oy = p.y;
        p.vx *= Math.pow(0.97, k);
        p.vy = p.vy * Math.pow(0.97, k) + 0.025 * k;
        p.x += p.vx * k;
        p.y += p.vy * k;
        p.life -= p.fade * k;
        if (p.life <= 0) {
          sparks.splice(j, 1);
          continue;
        }
        line(ox, oy, p.x, p.y, p.col, p.life);
      }
      x.globalAlpha = 1;
    }

    size();
    window.addEventListener('resize', size);
    let observer;
    if (window.IntersectionObserver) {
      observer = new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
      });
      observer.observe(box);
    }
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', size);
      observer?.disconnect();
    };
  }, []);

  return (
    <div id="plx-ny" className={styles.banner} ref={boxRef}>
      <canvas aria-hidden="true" />
      <div className={styles.text}>
        <p className={styles.title} ref={titleRef}>Happy New Year in Advance</p>
        <p className={styles.sub}>from all of us at Palixia</p>
      </div>
    </div>
  );
}
