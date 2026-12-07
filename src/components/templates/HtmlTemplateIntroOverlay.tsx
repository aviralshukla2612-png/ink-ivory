'use client';

import React, { useEffect, useRef, useState } from 'react';

export type HtmlIntroVariant =
  | 'template-02'
  | 'template-03'
  | 'template-04'
  | 'template-05'
  | 'template-06'
  | 'template-07'
  | 'template-08';

interface HtmlTemplateIntroOverlayProps {
  variant: HtmlIntroVariant;
  onComplete: () => void;
}

const LOTUS_RINGS = [
  { key: 'filigree', n: 24, r: 124, L: 50, w: 11, fill: 'rgba(244,215,127,0.14)', stroke: '#e6c26a', off: 0, d0: 1.05, step: 0.02, spinClass: 't02-spin' },
  { key: 'emerald', n: 16, r: 98, L: 62, w: 9, fill: 'url(#t02LgL)', stroke: '#8be3bd', off: 11.25, d0: 0.8, step: 0.025, spinClass: 't02-spin-rev' },
  { key: 'ivory', n: 16, r: 84, L: 60, w: 17, fill: 'url(#t02LgI)', stroke: '#d9aa45', off: 0, d0: 0.52, step: 0.028, spinClass: 't02-spin-rev' },
  { key: 'saffron', n: 12, r: 52, L: 58, w: 16, fill: 'url(#t02LgS)', stroke: '#ffd98a', off: 15, d0: 0.28, step: 0.03, spinClass: 't02-spin' },
  { key: 'marigold', n: 8, r: 30, L: 44, w: 13, fill: 'url(#t02LgD)', stroke: '#fff0b0', off: 22.5, d0: 0.05, step: 0.03, spinClass: 't02-spin-fast' },
] as const;

const LOTUS_CSS = `
  .t02-pt, .t02-dot { transform-box: fill-box; transform-origin: 50% 100%; transform: scale(0); opacity: 0; }
  .t02-dot { transform-origin: center; }
  .t02-pt { animation: t02Bloom 0.9s cubic-bezier(.2,1.3,.4,1) forwards; animation-delay: var(--dl); }
  .t02-dot { animation: t02Bloom 0.6s ease forwards; animation-delay: var(--dl); }
  @keyframes t02Bloom { to { transform: scale(1); opacity: 1; } }
  .t02-spin { transform-box: view-box; transform-origin: 200px 200px; animation: t02Spin 42s linear infinite; }
  .t02-spin-rev { transform-box: view-box; transform-origin: 200px 200px; animation: t02Spin 52s linear infinite reverse; }
  .t02-spin-fast { transform-box: view-box; transform-origin: 200px 200px; animation: t02Spin 26s linear infinite; }
  @keyframes t02Spin { to { transform: rotate(360deg); } }
  .t02-ringl { fill: none; stroke: #e6c26a; stroke-width: 0.85; stroke-dasharray: 1; stroke-dashoffset: 1; opacity: 0.8; animation: t02Draw 1.5s 1.2s ease forwards; }
  @keyframes t02Draw { to { stroke-dashoffset: 0; } }
`;

const T03_LAMP_CSS = `
  .t03-stage-wrap {
    animation: t03LampEnter 0.85s cubic-bezier(.22,1,.36,1) both;
  }
  @keyframes t03LampEnter {
    from { opacity: 0; transform: translateY(18px) scale(0.86); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  .t03-aura {
    animation: t03AuraPulse 2.4s ease-in-out infinite alternate;
  }
  @keyframes t03AuraPulse {
    from { opacity: 0.58; transform: scale(0.92); }
    to { opacity: 0.96; transform: scale(1.08); }
  }
  .t03-halo-ring {
    stroke-dasharray: 100;
    stroke-dashoffset: 100;
    animation: t03RingDraw 1.35s 0.15s ease-out forwards;
  }
  @keyframes t03RingDraw { to { stroke-dashoffset: 0; } }
  .t03-spin-cw {
    transform-box: view-box;
    transform-origin: 180px 185px;
    animation: t03Rot 44s linear infinite;
  }
  .t03-spin-ccw {
    transform-box: view-box;
    transform-origin: 180px 185px;
    animation: t03Rot 56s linear infinite reverse;
  }
  @keyframes t03Rot { to { transform: rotate(360deg); } }
  .t03-flame {
    transform-box: fill-box;
    transform-origin: 50% 92%;
    animation: t03FlameDance 1.2s ease-in-out infinite alternate;
  }
  @keyframes t03FlameDance {
    0% { transform: scaleY(0.92) skewX(-2.5deg); opacity: 0.9; }
    50% { transform: scaleY(1.09) skewX(2deg); opacity: 1; }
    100% { transform: scaleY(0.96) skewX(-1deg); opacity: 0.95; }
  }
  .t03-ray {
    transform-box: fill-box;
    transform-origin: center;
    animation: t03RayBreathe 2.1s ease-in-out infinite alternate;
  }
  @keyframes t03RayBreathe {
    from { opacity: 0.25; transform: scale(0.94); }
    to { opacity: 0.65; transform: scale(1.05); }
  }
`;

/**
 * Full-screen pure signature animation overlay for HTML templates (02-05)
 * when launched inside LiveDemoModal (zero names, text, or progress bars).
 */
export const HtmlTemplateIntroOverlay: React.FC<HtmlTemplateIntroOverlayProps> = ({
  variant,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onCompleteRef = useRef(onComplete);
  const [fadingOut, setFadingOut] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const finish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFadingOut(true);
    setTimeout(() => {
      onCompleteRef.current?.();
    }, 500);
  };

  useEffect(() => {
    const autoTimer = setTimeout(finish, 3200);
    return () => clearTimeout(autoTimer);
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = window.innerWidth;
    let H = window.innerHeight;

    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      cv.width = W * dpr;
      cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const rd = Math.random;
    const t0 = performance.now();
    let last = t0;

    // Variant 02: Floating Diyas + Golden Firework Rockets + Shimmer Dust
    const t02Dust = Array.from({ length: 65 }, () => ({
      x: rd() * W,
      y: rd() * H,
      r: 0.7 + rd() * 1.6,
      v: 0.14 + rd() * 0.38,
      dx: (rd() - 0.5) * 0.25,
      ph: rd() * 6.28,
    }));
    const diyas = Array.from({ length: 8 }, (_, i) => ({
      x: W * ((i + 0.5) / 8) + (rd() - 0.5) * 36,
      y: H * (0.64 + rd() * 0.22),
      v: 0.28 + rd() * 0.3,
      s: 0.8 + rd() * 0.42,
      ph: rd() * Math.PI * 2,
    }));
    const rockets: Array<{ x: number; y: number; vx: number; vy: number; ty: number; c: string }> = [];
    const sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; c: string }> = [];
    let nextFw = 0.05;

    const spawnRocket = (palette: string[]) => {
      rockets.push({
        x: W * (0.16 + rd() * 0.68),
        y: H * 0.9,
        vx: (rd() - 0.5) * 35,
        vy: -(H * 0.52 + rd() * H * 0.16),
        ty: H * (0.14 + rd() * 0.26),
        c: palette[Math.floor(rd() * palette.length)],
      });
    };

    const burstAt = (x: number, y: number, c: string) => {
      for (let k = 0; k < 30; k++) {
        const a = k * ((Math.PI * 2) / 30) + rd() * 0.2;
        const spd = 48 + rd() * 120;
        sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1, c });
      }
    };

    if (variant === 'template-02' || variant === 'template-04' || variant === 'template-06' || variant === 'template-07' || variant === 'template-08') {
      const pal =
        variant === 'template-02'
          ? ['#ffd875', '#ffb48a', '#fff1c1']
          : variant === 'template-06'
          ? ['#f6b6c8', '#ffd875', '#fff2d6', '#e5497f', '#c9a24b']
          : ['#f9c4d2', '#ffd875', '#fff2d6', '#e9a7b8', '#9ad0b8'];
      burstAt(W * 0.28, H * 0.28, pal[0]);
      burstAt(W * 0.72, H * 0.24, pal[1]);
      spawnRocket(pal);
      spawnRocket(pal);
    }

    // Variant 03: Kuthuvilakku Glowing Embers & Jasmine/Marigold Petals
    const t03Sparks = Array.from({ length: 40 }, () => ({
      x: rd() * W,
      y: H * (0.25 + rd() * 0.8),
      vy: 0.6 + rd() * 1.2,
      vx: (rd() - 0.5) * 0.45,
      r: 1.5 + rd() * 2.6,
      ph: rd() * 6.28,
      gold: rd() > 0.35,
    }));
    const t03Blossoms = Array.from({ length: 28 }, () => ({
      x: rd() * W,
      y: rd() * H,
      vy: 0.8 + rd() * 1.2,
      vx: (rd() - 0.5) * 0.7,
      rot: rd() * 6.28,
      vr: (rd() - 0.5) * 0.04,
      sz: 4.5 + rd() * 4.5,
      col: rd() > 0.4 ? '#fff8e8' : '#f4a21e',
    }));

    // Variant 04 & 05: Floating floral petals & rising Nilavilakku embers
    const petals = Array.from({ length: 42 }, () => ({
      x: rd() * W,
      y: rd() * H,
      vy: 0.85 + rd() * 1.35,
      vx: (rd() - 0.5) * 0.9,
      rot: rd() * 6.28,
      vr: (rd() - 0.5) * 0.04,
      sz: 6 + rd() * 6,
      col:
        variant === 'template-05'
          ? rd() > 0.4
            ? '#FDF3D6'
            : '#C91D42'
          : rd() > 0.45
          ? '#F9C4D2'
          : '#FFF3DF',
    }));

    const t05Embers = Array.from({ length: 58 }, () => ({
      x: rd() * W,
      y: H * (0.15 + rd() * 0.88),
      vy: 0.85 + rd() * 1.5,
      vx: (rd() - 0.5) * 0.7,
      r: 1.8 + rd() * 3.2,
      ph: rd() * 6.28,
      blossom: rd() > 0.55,
    }));

    const drawDiya = (d: (typeof diyas)[number], t: number) => {
      const yy = d.y + Math.sin(t * 1.4 + d.ph) * 4;
      const fl = 0.85 + Math.sin(t * 8 + d.ph * 2) * 0.15;
      ctx.save();
      ctx.translate(d.x, yy);
      ctx.scale(d.s, d.s);
      const gl = ctx.createRadialGradient(0, -12, 2, 0, -12, 42);
      gl.addColorStop(0, `rgba(255,195,80,${0.48 * fl})`);
      gl.addColorStop(1, 'rgba(255,170,40,0)');
      ctx.fillStyle = gl;
      ctx.fillRect(-52, -62, 104, 96);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath();
      ctx.ellipse(0, 11, 22, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b8651f';
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.quadraticCurveTo(0, 16, 15, 0);
      ctx.quadraticCurveTo(0, 5, -15, 0);
      ctx.fill();
      ctx.fillStyle = '#e8913a';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd86a';
      ctx.beginPath();
      ctx.moveTo(0, 1);
      ctx.quadraticCurveTo(-7, -11 * fl, 0, -23 * fl);
      ctx.quadraticCurveTo(7, -11 * fl, 0, 1);
      ctx.fill();
      ctx.fillStyle = '#fff6cf';
      ctx.beginPath();
      ctx.ellipse(0, -7, 2.2, 5 * fl, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawLoop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const elapsed = (now - t0) / 1000;
      const t = now / 1000;

      ctx.clearRect(0, 0, W, H);

      if (variant === 'template-02' || variant === 'template-04' || variant === 'template-06' || variant === 'template-07' || variant === 'template-08') {
        const pal =
          variant === 'template-02'
            ? ['#ffd875', '#ffb48a', '#fff1c1']
            : variant === 'template-06'
            ? ['#f6b6c8', '#ffd875', '#fff2d6', '#e5497f', '#c9a24b']
            : ['#f9c4d2', '#ffd875', '#fff2d6', '#e9a7b8', '#9ad0b8'];
        if (elapsed > nextFw && elapsed < 2.9) {
          spawnRocket(pal);
          nextFw = elapsed + (variant === 'template-04' ? 0.45 : 0.6) + rd() * 0.35;
        }
        for (let i = rockets.length - 1; i >= 0; i--) {
          const r = rockets[i];
          r.x += r.vx * dt;
          r.y += r.vy * dt;
          ctx.strokeStyle = r.c;
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(r.x, r.y);
          ctx.lineTo(r.x, r.y + 18);
          ctx.stroke();
          if (r.y <= r.ty) {
            burstAt(r.x, r.y, r.c);
            rockets.splice(i, 1);
          }
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vy += 72 * dt;
          s.life -= dt * 1.02;
          if (s.life <= 0) {
            sparks.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.fillStyle = s.c;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (variant === 'template-02') {
          for (const q of t02Dust) {
            q.y -= q.v;
            q.x += q.dx;
            if (q.y < -6) {
              q.y = H + 6;
              q.x = rd() * W;
            }
            const a = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + q.ph));
            ctx.fillStyle = `rgba(247,215,130,${a})`;
            ctx.beginPath();
            ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
            ctx.fill();
          }
          for (const d of diyas) {
            d.x += d.v;
            if (d.x > W + 48) d.x = -48;
            drawDiya(d, t);
          }
        }
      }

      if (variant === 'template-03') {
        for (const p of t03Sparks) {
          p.y -= p.vy;
          p.x += p.vx + Math.sin(t * 2.2 + p.ph) * 0.45;
          if (p.y < -24) {
            p.y = H + 24;
            p.x = rd() * W;
          }
          const pulse = 0.42 + 0.48 * Math.sin(t * 3.8 + p.ph);
          const rad = p.r * 3.2;
          const rg = ctx.createRadialGradient(p.x, p.y, 0.2, p.x, p.y, rad);
          rg.addColorStop(0, p.gold ? `rgba(255,236,160,${0.9 * pulse})` : `rgba(255,190,95,${0.85 * pulse})`);
          rg.addColorStop(1, 'rgba(255,180,60,0)');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const b of t03Blossoms) {
          b.y += b.vy * 0.85;
          b.x += b.vx + Math.sin(t * 1.6 + b.rot) * 0.4;
          b.rot += b.vr * 0.7;
          if (b.y > H + 24) {
            b.y = -24;
            b.x = rd() * W;
          }
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rot);
          ctx.globalAlpha = 0.78;
          ctx.fillStyle = b.col;
          const s = b.sz * 1.15;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(s * 0.9, -s * 0.2, 0, s);
          ctx.quadraticCurveTo(-s * 0.9, -s * 0.2, 0, -s);
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      if (variant === 'template-04' || variant === 'template-05') {
        for (const pt of petals) {
          pt.y += pt.vy;
          pt.x += pt.vx + Math.sin(t * 1.8 + pt.rot) * 0.4;
          pt.rot += pt.vr;
          if (pt.y > H + 20) {
            pt.y = -20;
            pt.x = rd() * W;
          }
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.rotate(pt.rot);
          ctx.globalAlpha = 0.78;
          ctx.fillStyle = pt.col;
          ctx.beginPath();
          ctx.ellipse(0, 0, pt.sz, pt.sz * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      }

      if (variant === 'template-05') {
        for (const p of t05Embers) {
          p.y -= p.vy;
          p.x += p.vx + Math.sin(t * 2 + p.ph) * 0.45;
          if (p.y < -20) {
            p.y = H + 20;
            p.x = rd() * W;
          }
          const op = 0.4 + 0.5 * Math.sin(t * 3.5 + p.ph);
          ctx.save();
          ctx.globalAlpha = Math.max(0.15, op);
          ctx.fillStyle = p.blossom ? '#FDF3D6' : '#FFD26A';
          ctx.beginPath();
          if (p.blossom) {
            ctx.ellipse(p.x, p.y, p.r * 1.7, p.r * 0.9, t + p.ph, 0, Math.PI * 2);
          } else {
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          }
          ctx.fill();
          ctx.restore();
        }
      }

      raf = requestAnimationFrame(drawLoop);
    };

    raf = requestAnimationFrame(drawLoop);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [variant]);

  const bgGradient =
    variant === 'template-02'
      ? 'radial-gradient(ellipse at center, #11382e 0%, #071b16 65%, #030d0b 100%)'
      : variant === 'template-03'
      ? 'radial-gradient(ellipse at center, #152b22 0%, #091812 60%, #040b08 100%)'
      : variant === 'template-04'
      ? 'radial-gradient(ellipse at center, #3b1728 0%, #1b0b13 65%, #0d0509 100%)'
      : variant === 'template-06'
      ? 'radial-gradient(ellipse at center, #4b2436 0%, #24101b 65%, #12070d 100%)'
      : variant === 'template-07'
      ? 'radial-gradient(ellipse at center, #4a352d 0%, #261a16 65%, #120b09 100%)'
      : variant === 'template-08'
      ? 'radial-gradient(ellipse at center, #4a1424 0%, #220810 65%, #0e0407 100%)'
      : 'radial-gradient(ellipse at center, #520d20 0%, #240610 65%, #110207 100%)';

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden select-none transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ background: bgGradient }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Template 02: Subtle Geometric Royal Heritage Tile & 5-Layer Blooming Lotus */}
      {variant === 'template-02' && (
        <>
          <style dangerouslySetInnerHTML={{ __html: LOTUS_CSS }} />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-55"
            style={{
              backgroundImage:
                "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='80'%3E%3Cpath d='M20 12c4 6 4 12 0 18-4-6-4-12 0-18zM60 52c4 6 4 12 0 18-4-6-4-12 0-18z' fill='%23e6c882' fill-opacity='.07'/%3E%3Cpath d='M60 14v8M56 18h8M20 54v8M16 58h8' stroke='%23e6c882' stroke-opacity='.1'/%3E%3C/svg%3E\")",
            }}
          />
          <div
            aria-hidden="true"
            className="relative z-10 flex items-center justify-center pointer-events-none"
            style={{
              width: 'clamp(220px, 52vmin, 420px)',
              aspectRatio: '1 / 1',
              filter: 'drop-shadow(0 0 22px rgba(244,193,90,0.34))',
            }}
          >
            <div
              className="absolute inset-4 rounded-full animate-pulse"
              style={{
                background: 'radial-gradient(circle, rgba(244,215,127,0.28), rgba(232,178,74,0.1) 46%, transparent 72%)',
              }}
            />
            <svg viewBox="0 0 400 400" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="t02LgI" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#f3dfaa" />
                  <stop offset="1" stopColor="#fffaf0" />
                </linearGradient>
                <linearGradient id="t02LgS" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#e8662c" />
                  <stop offset="1" stopColor="#ffbf55" />
                </linearGradient>
                <linearGradient id="t02LgD" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#f4a21c" />
                  <stop offset="1" stopColor="#ffe07a" />
                </linearGradient>
                <linearGradient id="t02LgL" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#14664c" />
                  <stop offset="1" stopColor="#5fd1a5" />
                </linearGradient>
              </defs>
              <circle className="t02-ringl" pathLength={1} cx="200" cy="200" r="182" />
              <circle className="t02-ringl" pathLength={1} cx="200" cy="200" r="176" style={{ opacity: 0.45 }} />
              <g className="t02-spin-rev">
                {Array.from({ length: 72 }).map((_, i) => {
                  const a = (i / 72) * Math.PI * 2;
                  const x = (200 + Math.cos(a) * 190).toFixed(1);
                  const y = (200 + Math.sin(a) * 190).toFixed(1);
                  return (
                    <circle
                      key={i}
                      className="t02-dot"
                      style={{ '--dl': `${(1.28 + i * 0.012).toFixed(2)}s` } as React.CSSProperties}
                      cx={x}
                      cy={y}
                      r={i % 3 === 0 ? 2.4 : 1.4}
                      fill="#f4d77f"
                    />
                  );
                })}
              </g>
              {LOTUS_RINGS.map((ring) => {
                const petPath = `M0 0C${ring.w} ${-ring.L * 0.3} ${ring.w * 1.08} ${-ring.L * 0.72} 0 ${-ring.L}C${-ring.w * 1.08} ${-ring.L * 0.72} ${-ring.w} ${-ring.L * 0.3} 0 0Z`;
                const ribPath = `M0 -${ring.L * 0.12}L0 -${ring.L * 0.8}`;
                return (
                  <g key={ring.key} className={ring.spinClass}>
                    {Array.from({ length: ring.n }).map((_, i) => {
                      const a = ring.off + (i * 360) / ring.n;
                      return (
                        <g key={i} transform={`rotate(${a} 200 200) translate(200 ${200 - ring.r})`}>
                          <path
                            className="t02-pt"
                            style={{ '--dl': `${(ring.d0 + i * ring.step).toFixed(2)}s` } as React.CSSProperties}
                            d={petPath}
                            fill={ring.fill}
                            stroke={ring.stroke}
                            strokeWidth="1.1"
                            strokeLinejoin="round"
                          />
                          <path
                            className="t02-pt"
                            style={{ '--dl': `${(ring.d0 + i * ring.step + 0.12).toFixed(2)}s` } as React.CSSProperties}
                            d={ribPath}
                            stroke={ring.stroke}
                            strokeWidth="0.8"
                            strokeOpacity="0.7"
                            fill="none"
                          />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
            </svg>
          </div>
        </>
      )}

      {/* Template 03: Illuminated Animated Kuthuvilakku Brass Lamp & Kolam Halo */}
      {variant === 'template-03' && (
        <>
          <style dangerouslySetInnerHTML={{ __html: T03_LAMP_CSS }} />
          <div
            aria-hidden="true"
            className="t03-stage-wrap relative z-10 flex items-center justify-center pointer-events-none"
            style={{ width: 'clamp(260px, 56vmin, 420px)', aspectRatio: '1 / 1' }}
          >
            <div
              className="t03-aura absolute inset-6 rounded-full blur-2xl"
              style={{
                background:
                  'radial-gradient(circle, rgba(255,222,125,0.52), rgba(242,165,45,0.2) 52%, transparent 74%)',
              }}
            />
            <svg
              viewBox="0 0 360 370"
              className="w-full h-full overflow-visible"
              style={{ filter: 'drop-shadow(0 0 22px rgba(255,195,70,0.55))' }}
            >
              <defs>
                <linearGradient id="modalLbr" x1="0" x2="1">
                  <stop offset="0" stopColor="#6e4210" />
                  <stop offset=".35" stopColor="#e6b559" />
                  <stop offset=".5" stopColor="#fff0b0" />
                  <stop offset=".7" stopColor="#c58c2e" />
                  <stop offset="1" stopColor="#6a3f0e" />
                </linearGradient>
                <linearGradient id="t03FlameGrad" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#e85e16" />
                  <stop offset=".55" stopColor="#ffb72e" />
                  <stop offset="1" stopColor="#fff7bf" />
                </linearGradient>
              </defs>

              {/* Animated Temple Kolam Aura Rings */}
              <circle
                className="t03-halo-ring"
                pathLength={100}
                cx="180"
                cy="185"
                r="156"
                fill="none"
                stroke="#d9aa45"
                strokeWidth="1"
                strokeOpacity="0.45"
              />
              <circle
                className="t03-halo-ring"
                pathLength={100}
                cx="180"
                cy="185"
                r="146"
                fill="none"
                stroke="#f4d77f"
                strokeWidth="0.7"
                strokeOpacity="0.35"
              />
              <g className="t03-spin-cw">
                {Array.from({ length: 24 }).map((_, i) => {
                  const ang = (i * 360) / 24;
                  return (
                    <ellipse
                      key={`tp-${i}`}
                      cx="180"
                      cy="38"
                      rx="7"
                      ry="18"
                      fill="rgba(244,215,127,0.09)"
                      stroke="#e6c26a"
                      strokeOpacity="0.35"
                      strokeWidth="0.9"
                      transform={`rotate(${ang} 180 185)`}
                    />
                  );
                })}
              </g>
              <g className="t03-spin-ccw">
                {Array.from({ length: 48 }).map((_, i) => {
                  const a = (i / 48) * Math.PI * 2;
                  const x = (180 + Math.cos(a) * 164).toFixed(1);
                  const y = (185 + Math.sin(a) * 164).toFixed(1);
                  return (
                    <circle
                      key={`td-${i}`}
                      cx={x}
                      cy={y}
                      r={i % 3 === 0 ? 2.2 : 1.2}
                      fill="#f4d77f"
                      fillOpacity="0.55"
                    />
                  );
                })}
              </g>

              {/* Soft radiant halo behind 5 flames */}
              <ellipse
                className="t03-ray"
                cx="180"
                cy="158"
                rx="88"
                ry="44"
                fill="rgba(255,214,105,0.22)"
              />

              {/* Centered Kuthuvilakku Brass Lamp (shifted inside 360x370 kolam circle) */}
              <g transform="translate(60 32)">
                <path d="M50 154C50 64 190 64 190 154" fill="none" stroke="url(#modalLbr)" strokeWidth="7.5" />
                <circle cx="120" cy="68" r="8" fill="url(#modalLbr)" />
                <path d="M114 60h12l-6-15z" fill="url(#modalLbr)" />

                {/* 5 Independently Flickering Golden Flames */}
                {[
                  { cx: 56, h: 27, dl: '0s' },
                  { cx: 88, h: 27, dl: '-0.35s' },
                  { cx: 120, h: 36, dl: '-0.18s' },
                  { cx: 152, h: 27, dl: '-0.62s' },
                  { cx: 184, h: 27, dl: '-0.44s' },
                ].map((f) => (
                  <g
                    key={f.cx}
                    className="t03-flame"
                    style={{ animationDelay: f.dl }}
                  >
                    <path
                      d={`M${f.cx} 148c-${f.h > 30 ? 9.5 : 7.5}-10-${f.h > 30 ? 9.5 : 7.5}-22 0-${f.h} ${f.h > 30 ? 9.5 : 7.5} 14 ${f.h > 30 ? 9.5 : 7.5} 26 0 ${f.h}z`}
                      fill="url(#t03FlameGrad)"
                    />
                    <path
                      d={`M${f.cx} 146c-3.2-6.5-3.2-13 0-${f.h * 0.56} 3.2 7 3.2 13.5 0 ${f.h * 0.56}z`}
                      fill="#fff7d4"
                    />
                  </g>
                ))}

                {/* Oil Basin & Intricate Turned Pedestal */}
                <path d="M40 154h160q-8 31-80 31T40 154z" fill="url(#modalLbr)" />
                <ellipse cx="120" cy="154" rx="80" ry="8.5" fill="#f4d77a" />
                <ellipse cx="120" cy="186" rx="16" ry="5" fill="#c58c2e" />
                <rect x="110" y="186" width="20" height="86" fill="url(#modalLbr)" />
                <ellipse cx="120" cy="222" rx="15" ry="4.5" fill="#e6b559" />
                <ellipse cx="120" cy="248" rx="18" ry="5" fill="#e6b559" />
                <path d="M76 280q44-15 88 0l-9-22q-35-8-70 0z" fill="url(#modalLbr)" />
                <path d="M48 302h144l-12-24H60z" fill="url(#modalLbr)" />
              </g>
            </svg>
          </div>
        </>
      )}

      {/* Top-Right Subtle "Skip opening" Pill */}
      <button
        type="button"
        onClick={finish}
        className="absolute top-5 right-5 z-30 text-xs font-medium text-[#f7de8a]/90 hover:text-white bg-black/45 hover:bg-black/70 border border-[#d9a521]/40 px-4 py-1.5 rounded-full backdrop-blur-md transition-all cursor-pointer"
      >
        Skip opening
      </button>
    </div>
  );
};

export default HtmlTemplateIntroOverlay;
