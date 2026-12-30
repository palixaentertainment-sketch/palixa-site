'use client';

import { useEffect, useRef } from 'react';
import styles from './ChristmasHomepageBanner.module.css';

export default function ChristmasHomepageBanner() {
  const boxRef = useRef(null);
  const titleRef = useRef(null);

  useEffect(() => {
    const b = boxRef.current;
    if (!b) return;
    const c = b.querySelector('canvas');
    const x = c?.getContext('2d');
    if (!x) return;

    let s = [];
    let n = 0;
    let rafId;
    let width = 0;
    let height = 0;
    const cols = ['#5b14c9', '#8b3cf0', '#d9368b', '#f0a000', '#14b5c4'];
    const d = new Date();

    if (d.getFullYear() === 2027 && d.getMonth() === 0 && d.getDate() <= 7) {
      if (titleRef.current) titleRef.current.textContent = 'Happy New Year 2027';
    }

    function draw() {
      width = b.clientWidth;
      height = b.clientHeight;
      if (c.width !== width || c.height !== height) {
        c.width = width;
        c.height = height;
      }

      x.globalCompositeOperation = 'destination-out';
      x.globalAlpha = 1;
      x.fillStyle = 'rgba(0,0,0,.2)';
      x.fillRect(0, 0, width, height);
      x.globalCompositeOperation = 'source-over';

      if (n-- <= 0) {
        n = 30;
        const px = width * (Math.random() < .5 ? .1 : .9) + (Math.random() - .5) * width * .12;
        const py = height * (.25 + Math.random() * .5);
        const col = cols[Math.random() * cols.length | 0];
        for (let i = 0; i < 36; i++) {
          const a = i / 36 * 6.283;
          const v = .4 + Math.random() * 1.3;
          s.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, col });
        }
      }

      s = s.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= .97;
        p.vy = p.vy * .97 + .02;
        p.l -= .018;
        if (p.l <= 0) return false;
        x.globalAlpha = p.l;
        x.fillStyle = p.col;
        x.beginPath();
        x.arc(p.x, p.y, 1.5, 0, 6.283);
        x.fill();
        return true;
      });

      rafId = requestAnimationFrame(draw);
    }

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div id="plx-fw" className={styles.banner} ref={boxRef}>
      <canvas aria-hidden="true" />
      <div className={styles.text}>
        <div id="plx-fw-title" className={styles.title} ref={titleRef}>Happy New Year in Advance</div>
        <div className={styles.sub}>from all of us at Palixia</div>
      </div>
    </div>
  );
}
