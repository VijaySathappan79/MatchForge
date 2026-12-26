import React, { useEffect, useRef } from 'react';
import { useMotion } from './MotionProvider';

/**
 * Ambient Cosmic Background Wall for MatchForge:
 * - Soft slow-drifting nebula aurora washes (CSS GPU layers)
 * - Lightweight canvas starfield with twinkling stars, subtle constellation links,
 *   mouse parallax, and occasional diagonal shooting star streaks
 * - Adapts seamlessly between dark (Carbon) and light (Paper) themes
 * - Automatically pauses when motion is disabled or tab is hidden
 */
export default function CosmicBackground({ darkMode = false }) {
  const { effectiveReduced, pageHidden } = useMotion();
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const darkRef = useRef(darkMode);
  darkRef.current = darkMode;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.8);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // Responsive star count (lightweight even on laptops/mobile)
    const count = Math.min(95, Math.max(40, Math.floor((width * height) / 16000)));
    // Zero blue / purple: warm obsidian, crimson, amber gold, jade emerald
    const paletteDark = ['#F5F5F0', '#FDE68A', '#FCA5A5', '#A7F3D0', '#D4D4D8'];
    const paletteLight = ['#171717', '#B45309', '#E53935', '#16845B', '#525252'];

    const stars = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.05 - Math.random() * 0.12,
      depth: 0.3 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.008 + Math.random() * 0.016,
      colorIdx: i % 5,
    }));

    let meteor = null;
    let nextMeteorAt = performance.now() + 3800 + Math.random() * 4500;

    const onMouseMove = (e) => {
      mouseRef.current.tx = (e.clientX / Math.max(1, width) - 0.5) * 28;
      mouseRef.current.ty = (e.clientY / Math.max(1, height) - 0.5) * 20;
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('resize', resize);

    const drawFrame = (ts) => {
      const isDark = darkRef.current;
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse parallax interpolation
      const m = mouseRef.current;
      m.x += (m.tx - m.x) * 0.04;
      m.y += (m.ty - m.y) * 0.04;

      const projected = [];

      // Draw drifting twinkling stars
      for (let i = 0; i < stars.length; i += 1) {
        const s = stars[i];
        if (!effectiveReduced) {
          s.x += s.vx;
          s.y += s.vy;
          s.phase += s.twinkleSpeed;

          if (s.x < -10) s.x = width + 10;
          if (s.x > width + 10) s.x = -10;
          if (s.y < -10) s.y = height + 10;
          if (s.y > height + 10) s.y = -10;
        }

        const px = s.x + m.x * s.depth;
        const py = s.y + m.y * s.depth;
        const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(s.phase));
        const alpha = isDark ? twinkle * 0.82 : twinkle * 0.34;

        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? paletteDark[s.colorIdx] : paletteLight[s.colorIdx];
        ctx.globalAlpha = alpha;
        ctx.fill();

        // Subtle soft halo on brighter stars in dark mode
        if (isDark && s.r > 1.75) {
          ctx.beginPath();
          ctx.arc(px, py, s.r * 2.8, 0, Math.PI * 2);
          ctx.fillStyle = paletteDark[s.colorIdx];
          ctx.globalAlpha = alpha * 0.14;
          ctx.fill();
        }

        projected.push({ x: px, y: py });
      }

      // Faint mathematical constellation lines connecting nearby stars
      const maxDist = 115;
      const maxDistSq = maxDist * maxDist;
      ctx.lineWidth = 0.65;
      ctx.strokeStyle = isDark ? '#D4D4CE' : '#171717';
      for (let i = 0; i < projected.length; i += 1) {
        const a = projected[i];
        let links = 0;
        for (let j = i + 1; j < projected.length && links < 2; j += 1) {
          const b = projected[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < maxDistSq) {
            const strength = 1 - Math.sqrt(dSq) / maxDist;
            ctx.globalAlpha = strength * (isDark ? 0.16 : 0.075);
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            links += 1;
          }
        }
      }

      // Occasional shooting star streak
      if (!effectiveReduced && !meteor && ts >= nextMeteorAt) {
        meteor = {
          x: Math.random() * width * 0.75 + width * 0.1,
          y: Math.random() * height * 0.35,
          vx: 7.5 + Math.random() * 4.5,
          vy: 3.2 + Math.random() * 2.2,
          life: 0,
          maxLife: 48 + Math.random() * 20,
        };
      }

      if (meteor) {
        meteor.x += meteor.vx;
        meteor.y += meteor.vy;
        meteor.life += 1;
        const progress = meteor.life / meteor.maxLife;
        const fade = Math.sin(progress * Math.PI);
        const tailX = meteor.x - meteor.vx * 11;
        const tailY = meteor.y - meteor.vy * 11;

        const grad = ctx.createLinearGradient(tailX, tailY, meteor.x, meteor.y);
        if (isDark) {
          grad.addColorStop(0, 'rgba(229,57,53,0)');
          grad.addColorStop(0.55, `rgba(245,158,11,${fade * 0.55})`);
          grad.addColorStop(1, `rgba(255,248,235,${fade * 0.95})`);
        } else {
          grad.addColorStop(0, 'rgba(229,57,53,0)');
          grad.addColorStop(0.6, `rgba(180,83,9,${fade * 0.35})`);
          grad.addColorStop(1, `rgba(229,57,53,${fade * 0.65})`);
        }

        ctx.globalAlpha = 1;
        ctx.strokeStyle = grad;
        ctx.lineWidth = isDark ? 1.8 : 1.3;
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(meteor.x, meteor.y);
        ctx.stroke();

        if (meteor.life >= meteor.maxLife) {
          meteor = null;
          nextMeteorAt = ts + 5200 + Math.random() * 6800;
        }
      }

      ctx.globalAlpha = 1;
    };

    if (effectiveReduced) {
      drawFrame(performance.now());
      return () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('resize', resize);
      };
    }

    if (pageHidden) {
      return () => {
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('resize', resize);
      };
    }

    const loop = (ts) => {
      drawFrame(ts);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', resize);
    };
  }, [effectiveReduced, pageHidden]);

  return (
    <div
      aria-hidden="true"
      className="no-print mf-cosmic-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Subtle Drifting Cosmic Nebula Orbs */}
      <div className="mf-cosmic-orb mf-cosmic-orb-a" />
      <div className="mf-cosmic-orb mf-cosmic-orb-b" />
      <div className="mf-cosmic-orb mf-cosmic-orb-c" />

      {/* Subtle Architectural Dot / Star Grid Texture */}
      <div className="mf-cosmic-grid absolute inset-0" />

      {/* Live Canvas Starfield + Constellations + Shooting Stars */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
