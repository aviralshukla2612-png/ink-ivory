'use client';

import React, { useEffect, useRef, useState } from 'react';

export type HtmlIntroVariant =
  | 'template-02'
  | 'template-03'
  | 'template-04'
  | 'template-05';

interface HtmlTemplateIntroOverlayProps {
  variant: HtmlIntroVariant;
  onComplete: () => void;
}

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

    if (variant === 'template-02' || variant === 'template-04') {
      const pal =
        variant === 'template-02'
          ? ['#ffd875', '#ffb48a', '#fff1c1']
          : ['#f9c4d2', '#ffd875', '#fff2d6', '#e9a7b8', '#9ad0b8'];
      burstAt(W * 0.28, H * 0.28, pal[0]);
      burstAt(W * 0.72, H * 0.24, pal[1]);
      spawnRocket(pal);
      spawnRocket(pal);
    }

    // Variant 03: Kuthuvilakku Sparks, Spinning 4-point Shooting Stars, Blossoms
    const t03Sparks = Array.from({ length: 40 }, () => ({
      x: rd() * W,
      y: H * (0.25 + rd() * 0.8),
      vy: 0.6 + rd() * 1.2,
      vx: (rd() - 0.5) * 0.45,
      r: 1.5 + rd() * 2.6,
      ph: rd() * 6.28,
      gold: rd() > 0.35,
    }));
    const t03Stars = Array.from({ length: 28 }, () => ({
      x: rd() * W,
      y: H * (0.18 + rd() * 0.65),
      vx: (rd() - 0.5) * 1.4,
      vy: -0.6 - rd() * 1.1,
      sz: 6 + rd() * 7.5,
      ph: rd() * 6.28,
    }));
    const t03Blossoms = Array.from({ length: 24 }, () => ({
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

      if (variant === 'template-02' || variant === 'template-04') {
        const pal =
          variant === 'template-02'
            ? ['#ffd875', '#ffb48a', '#fff1c1']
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
          p.x += p.vx + Math.sin(t * 2 + p.ph) * 0.35;
          if (p.y < -20) {
            p.y = H + 20;
            p.x = rd() * W;
          }
          const al = 0.4 + 0.5 * Math.sin(t * 4 + p.ph);
          ctx.fillStyle = p.gold
            ? `rgba(255,214,102,${Math.max(0.15, al)})`
            : `rgba(255,158,64,${Math.max(0.15, al)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const st of t03Stars) {
          st.x += st.vx;
          st.y += st.vy;
          if (st.y < -30) {
            st.x = W * 0.5 + (rd() - 0.5) * W * 0.6;
            st.y = H * 0.68 + rd() * 60;
          }
          const op = 0.48 + 0.5 * Math.sin(t * 5 + st.ph);
          ctx.save();
          ctx.translate(st.x, st.y);
          ctx.rotate(t + st.ph);
          ctx.fillStyle = `rgba(255,222,120,${Math.max(0.2, op)})`;
          ctx.beginPath();
          for (let k = 0; k < 4; k++) {
            const r = st.sz;
            ctx.lineTo(0, -r);
            ctx.lineTo(r * 0.25, -r * 0.25);
            ctx.rotate(Math.PI / 2);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        for (const b of t03Blossoms) {
          b.y += b.vy;
          b.x += b.vx;
          b.rot += b.vr;
          if (b.y > H + 20) {
            b.y = -20;
            b.x = rd() * W;
          }
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(b.rot);
          ctx.fillStyle = b.col;
          ctx.globalAlpha = 0.8;
          ctx.beginPath();
          ctx.ellipse(0, 0, b.sz, b.sz * 0.55, 0, 0, Math.PI * 2);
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

      {/* Template 02: Pure Golden Lotus Aura in center */}
      {variant === 'template-02' && (
        <div
          aria-hidden="true"
          className="relative z-10 w-40 h-40 sm:w-52 sm:h-52 flex items-center justify-center pointer-events-none"
        >
          <div className="absolute inset-0 rounded-full bg-[#e9c27a]/20 blur-2xl animate-pulse" />
          <svg viewBox="-60 -60 120 120" className="w-full h-full drop-shadow-[0_0_24px_rgba(233,194,122,0.55)]">
            {Array.from({ length: 12 }).map((_, i) => (
              <g key={i} transform={`rotate(${i * 30})`}>
                <path
                  d="M0,-12 C12,-24 10,-44 0,-52 C-10,-44 -12,-24 0,-12 Z"
                  fill={i % 2 === 0 ? 'rgba(233,194,122,0.34)' : 'rgba(247,222,138,0.22)'}
                  stroke="#e9c27a"
                  strokeWidth="1.2"
                />
              </g>
            ))}
            <circle cx="0" cy="0" r="10" fill="#ffd875" opacity="0.8" />
          </svg>
        </div>
      )}

      {/* Template 03: Illuminated 5-Flame Kuthuvilakku Brass Lamp */}
      {variant === 'template-03' && (
        <div
          aria-hidden="true"
          className="relative z-10 w-44 h-56 sm:w-52 sm:h-64 flex items-center justify-center pointer-events-none"
        >
          <div
            className="absolute inset-2 rounded-full blur-2xl"
            style={{
              background:
                'radial-gradient(circle, rgba(255,215,110,0.48), rgba(255,165,45,0.16) 55%, transparent 75%)',
            }}
          />
          <svg
            viewBox="0 0 240 330"
            className="w-full h-full"
            style={{ filter: 'drop-shadow(0 0 24px rgba(255,195,70,0.72))' }}
          >
            <defs>
              <linearGradient id="modalLbr" x1="0" x2="1">
                <stop offset="0" stopColor="#6e4210" />
                <stop offset=".35" stopColor="#e6b559" />
                <stop offset=".5" stopColor="#fff0b0" />
                <stop offset=".7" stopColor="#c58c2e" />
                <stop offset="1" stopColor="#6a3f0e" />
              </linearGradient>
            </defs>
            <path d="M50 160C50 70 190 70 190 160" fill="none" stroke="url(#modalLbr)" strokeWidth="8" />
            <circle cx="120" cy="74" r="8" fill="url(#modalLbr)" />
            <path d="M114 66h12l-6-14z" fill="url(#modalLbr)" />
            {[
              { cx: 56, h: 26 },
              { cx: 88, h: 26 },
              { cx: 120, h: 34 },
              { cx: 152, h: 26 },
              { cx: 184, h: 26 },
            ].map((f) => (
              <g key={f.cx}>
                <path
                  d={`M${f.cx} 152c-${f.h > 28 ? 9 : 7}-10-${f.h > 28 ? 9 : 7}-20 0-${f.h} ${f.h > 28 ? 9 : 7} 14 ${f.h > 28 ? 9 : 7} 24 0 ${f.h}z`}
                  fill="#ffb12e"
                />
                <path d={`M${f.cx} 150c-3-6-3-12 0-19 3 7 3 13 0 19z`} fill="#fff3b0" />
              </g>
            ))}
            <path d="M42 160h156q-8 30-78 30T42 160z" fill="url(#modalLbr)" />
            <ellipse cx="120" cy="160" rx="78" ry="9" fill="#f4d77a" />
            <rect x="110" y="190" width="20" height="100" fill="url(#modalLbr)" />
            <path d="M78 296q42-14 84 0l-8-22q-34-8-68 0z" fill="url(#modalLbr)" />
            <path d="M50 318h140l-12-26H62z" fill="url(#modalLbr)" />
          </svg>
        </div>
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
