import React, { useEffect, useRef } from 'react';
import { TYPE_COLORS } from '../data/kantoPokedex';
import type { PokemonType, RouteTheme } from '../types/game';

interface BattleCanvasProps {
  theme: RouteTheme;
  gymType?: PokemonType;
  timeOfDay?: 'auto' | 'day' | 'sunset' | 'night';
}

interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
}

export const BattleCanvas: React.FC<BattleCanvasProps> = ({
  theme,
  gymType,
  timeOfDay = 'auto',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const resolvedTime: 'day' | 'sunset' | 'night' =
      timeOfDay === 'auto'
        ? (() => {
            const hr = new Date().getHours();
            if (hr >= 17 && hr <= 19) return 'sunset';
            if (hr >= 20 || hr <= 5) return 'night';
            return 'day';
          })()
        : timeOfDay;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 280;
    const H = 160;

    const clouds = [
      { x: 18, y: 14, w: 34, speed: 0.12 },
      { x: 125, y: 22, w: 26, speed: 0.09 },
      { x: 220, y: 11, w: 38, speed: 0.15 },
    ];

    const particles: AmbientParticle[] = Array.from({ length: 14 }).map((_, i) => {
      let color = '#A7F3D0';
      if (theme === 'forest') color = i % 2 === 0 ? '#4ADE80' : '#BEF264';
      else if (theme === 'cave') color = i % 2 === 0 ? '#7DD3FC' : '#E9D5FF';
      else if (theme === 'water') color = '#E0F2FE';
      else if (theme === 'gym' || theme === 'elite-four') {
        color = gymType ? TYPE_COLORS[gymType] : '#FACC15';
      }
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx: theme === 'forest' ? 0.16 : (Math.random() - 0.5) * 0.12,
        vy: theme === 'forest' ? 0.22 : theme === 'gym' ? -0.22 : 0.08,
        size: i % 3 === 0 ? 2 : 1,
        color,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let animId = 0;
    let lastTime = 0;
    let tick = 0;

    const drawSky = (topH: number) => {
      if (resolvedTime === 'sunset') {
        ctx.fillStyle = '#9D174D';
        ctx.fillRect(0, 0, W, Math.floor(topH * 0.36));
        ctx.fillStyle = '#EA580C';
        ctx.fillRect(0, Math.floor(topH * 0.36), W, Math.floor(topH * 0.34));
        ctx.fillStyle = '#FDBA74';
        ctx.fillRect(0, Math.floor(topH * 0.7), W, topH - Math.floor(topH * 0.7));
      } else if (resolvedTime === 'night') {
        ctx.fillStyle = '#090D1F';
        ctx.fillRect(0, 0, W, Math.floor(topH * 0.4));
        ctx.fillStyle = '#171C3A';
        ctx.fillRect(0, Math.floor(topH * 0.4), W, Math.floor(topH * 0.35));
        ctx.fillStyle = '#262E59';
        ctx.fillRect(0, Math.floor(topH * 0.75), W, topH - Math.floor(topH * 0.75));
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(236, 12, 8, 8);
        [24, 68, 108, 152, 194, 258].forEach((sx, i) => {
          if ((tick + i) % 10 !== 0) ctx.fillRect(sx, 7 + (i % 4) * 8, 2, 2);
        });
      } else {
        ctx.fillStyle = '#4FA8F5';
        ctx.fillRect(0, 0, W, Math.floor(topH * 0.36));
        ctx.fillStyle = '#7CC4FF';
        ctx.fillRect(0, Math.floor(topH * 0.36), W, Math.floor(topH * 0.34));
        ctx.fillStyle = '#B5E2FF';
        ctx.fillRect(0, Math.floor(topH * 0.7), W, topH - Math.floor(topH * 0.7));
      }

      if (resolvedTime !== 'night') {
        for (const c of clouds) {
          c.x += c.speed;
          if (c.x > W + 10) c.x = -c.w - 10;
          const x = Math.floor(c.x);
          const y = Math.floor(c.y);
          ctx.fillStyle = resolvedTime === 'sunset' ? '#FED7AA' : '#FFFFFF';
          ctx.fillRect(x, y + 3, c.w, 5);
          ctx.fillRect(x + 4, y + 1, c.w - 8, 4);
        }
      }
    };

    const drawPixelTree = (tx: number, ty: number) => {
      const x = Math.floor(tx);
      const y = Math.floor(ty);
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(x + 7, y + 14, 6, 10);
      ctx.fillStyle = '#1B5E20';
      ctx.fillRect(x + 2, y + 4, 16, 12);
      ctx.fillRect(x + 5, y, 10, 14);
      ctx.fillStyle = '#2E7D32';
      ctx.fillRect(x + 3, y + 3, 12, 9);
      ctx.fillStyle = '#4CAF50';
      ctx.fillRect(x + 5, y + 2, 7, 4);
    };

    const render = (now: number) => {
      animId = window.requestAnimationFrame(render);
      if (now - lastTime < 55) return;
      lastTime = now;
      tick += 1;
      ctx.imageSmoothingEnabled = false;

      if (theme === 'grass') {
        drawSky(86);
        ctx.fillStyle = resolvedTime === 'night' ? '#334155' : '#6B9AC4';
        for (let i = 0; i < 4; i++) {
          const mx = i * 80 - 12;
          ctx.beginPath();
          ctx.moveTo(mx, 86);
          ctx.lineTo(mx + 44, 52);
          ctx.lineTo(mx + 88, 86);
          ctx.fill();
        }
        [8, 34, 60, 200, 226, 252].forEach((tx) => drawPixelTree(tx, 64));

        // Seamless Ground
        ctx.fillStyle = resolvedTime === 'night' ? '#245935' : '#5BB344';
        ctx.fillRect(0, 86, W, 10);
        ctx.fillStyle = resolvedTime === 'night' ? '#2F6E42' : '#7ED957';
        ctx.fillRect(0, 96, W, H - 96);

        for (let gx = 8; gx < W; gx += 22) {
          const sway = Math.sin(tick * 0.1 + gx) > 0 ? 1 : 0;
          ctx.fillStyle = resolvedTime === 'night' ? '#1E462A' : '#4A9C35';
          ctx.fillRect(gx + sway, 104 + (gx % 9), 2, 4);
          ctx.fillRect(gx + 3 + sway, 105 + (gx % 9), 2, 3);
        }
      } else if (theme === 'forest') {
        ctx.fillStyle = '#143628';
        ctx.fillRect(0, 0, W, 92);
        ctx.fillStyle = 'rgba(254, 240, 138, 0.08)';
        ctx.beginPath();
        ctx.moveTo(50, 0);
        ctx.lineTo(88, 0);
        ctx.lineTo(135, 118);
        ctx.lineTo(75, 118);
        ctx.fill();

        [10, 48, 214, 248].forEach((tx) => {
          ctx.fillStyle = '#3E2723';
          ctx.fillRect(tx, 18, 16, 76);
          ctx.fillStyle = '#5D4037';
          ctx.fillRect(tx + 3, 18, 4, 76);
        });
        ctx.fillStyle = '#1B4D3E';
        ctx.fillRect(0, 0, W, 24);
        ctx.fillStyle = '#2D6A4F';
        ctx.fillRect(0, 92, W, 10);
        ctx.fillStyle = '#40916C';
        ctx.fillRect(0, 102, W, H - 102);
      } else if (theme === 'cave') {
        ctx.fillStyle = '#1F1B24';
        ctx.fillRect(0, 0, W, 90);
        ctx.fillStyle = '#332C3B';
        ctx.fillRect(0, 0, 38, 90);
        ctx.fillRect(W - 38, 0, 38, 90);
        ctx.fillStyle = '#463D52';
        [24, 68, 118, 166, 214, 248].forEach((sx, i) => {
          const sh = 16 + (i % 3) * 8;
          ctx.fillRect(sx, 0, 10, sh);
          ctx.fillRect(sx + 2, sh, 6, 5);
        });
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(26, 72, 4, 16);
        ctx.fillStyle = '#C084FC';
        ctx.fillRect(244, 70, 5, 18);
        ctx.fillStyle = '#3A3242';
        ctx.fillRect(0, 90, W, 10);
        ctx.fillStyle = '#4E4459';
        ctx.fillRect(0, 100, W, H - 100);
      } else if (theme === 'water') {
        drawSky(76);
        // Distant shoreline / S.S. Anne silhouette
        ctx.fillStyle = resolvedTime === 'night' ? '#1E293B' : '#475569';
        ctx.fillRect(0, 70, W, 6);
        // Cruise ship silhouette on horizon
        ctx.fillStyle = '#E2E8F0';
        ctx.fillRect(195, 58, 54, 12);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(210, 52, 8, 6);
        ctx.fillRect(224, 52, 8, 6);

        // Seamless Ocean
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(0, 76, W, 8);
        ctx.fillStyle = '#0EA5E9';
        ctx.fillRect(0, 84, W, 36);
        ctx.fillStyle = '#0369A1';
        ctx.fillRect(0, 120, W, H - 120);

        ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
        for (let wy = 92; wy < H; wy += 18) {
          for (let wx = (wy % 36) + (tick % 36) - 36; wx < W; wx += 56) {
            ctx.fillRect(Math.floor(wx), wy, 10, 1);
          }
        }
      } else {
        const isE4 = theme === 'elite-four';
        const crest = gymType ? TYPE_COLORS[gymType] : '#EF4444';
        ctx.fillStyle =
          gymType === 'Fogo'
            ? '#2A0F0F'
            : gymType === 'Elétrico'
            ? '#131A26'
            : isE4
            ? '#17153B'
            : '#1E293B';
        ctx.fillRect(0, 0, W, 88);

        ctx.fillStyle = crest;
        ctx.globalAlpha = 0.25;
        ctx.beginPath();
        ctx.arc(140, 44, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        ctx.fillStyle = isE4 ? '#2E236C' : '#334155';
        ctx.fillRect(0, 88, W, H - 88);
        ctx.fillStyle = isE4 ? '#4338CA' : '#475569';
        for (let fy = 92; fy < H; fy += 14) {
          for (let fx = (fy % 28 === 0 ? 0 : 18); fx < W; fx += 36) {
            ctx.fillRect(fx, fy, 18, 14);
          }
        }
      }

      for (const p of particles) {
        p.x += p.vx + Math.sin(tick * 0.1 + p.phase) * 0.1;
        p.y += p.vy;
        if (p.y > H) p.y = 0;
        if (p.y < 0) p.y = H;
        if (p.x > W) p.x = 0;
        if (p.x < 0) p.x = W;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
      }
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [theme, gymType, timeOfDay]);

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={160}
      className="route-scenery-svg pixelated"
    />
  );
};
