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
      { x: 18, y: 15, w: 36, speed: 0.14 },
      { x: 120, y: 24, w: 28, speed: 0.1 },
      { x: 215, y: 12, w: 40, speed: 0.17 },
    ];

    const particles: AmbientParticle[] = Array.from({ length: 18 }).map((_, i) => {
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
        vx: theme === 'forest' ? 0.18 : (Math.random() - 0.5) * 0.15,
        vy: theme === 'forest' ? 0.25 : theme === 'gym' ? -0.25 : 0.1,
        size: i % 3 === 0 ? 2 : 1,
        color,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let animId = 0;
    let lastTime = 0;
    let tick = 0;

    const drawPixelCloud = (cx: number, cy: number, w: number) => {
      const x = Math.floor(cx);
      const y = Math.floor(cy);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y + 4, w, 6);
      ctx.fillRect(x + 4, y + 1, w - 8, 5);
      ctx.fillRect(x + 9, y - 2, w - 18, 4);
      ctx.fillStyle = '#DCEEFF';
      ctx.fillRect(x + 2, y + 9, w - 4, 2);
    };

    const drawPixelTree = (tx: number, ty: number) => {
      const x = Math.floor(tx);
      const y = Math.floor(ty);
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(x + 8, y + 15, 6, 11);
      ctx.fillStyle = '#1B5E20';
      ctx.fillRect(x + 2, y + 4, 18, 13);
      ctx.fillRect(x + 5, y, 12, 15);
      ctx.fillStyle = '#2E7D32';
      ctx.fillRect(x + 3, y + 3, 14, 10);
      ctx.fillStyle = '#4CAF50';
      ctx.fillRect(x + 6, y + 2, 8, 5);
    };

    const drawPlatform = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      outer: string,
      mid: string,
      inner: string
    ) => {
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, rx + 2, ry + 1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mid;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1, Math.round(rx * 0.82), Math.round(ry * 0.7), 0, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawDualPlatforms = (outer: string, mid: string, inner: string) => {
      // Player Platform (bottom-left) + Enemy Platform (center-right)
      drawPlatform(62, 138, 44, 10, outer, mid, inner);
      drawPlatform(168, 114, 58, 14, outer, mid, inner);
    };

    const render = (now: number) => {
      animId = window.requestAnimationFrame(render);
      if (now - lastTime < 50) return;
      lastTime = now;
      tick += 1;
      ctx.imageSmoothingEnabled = false;

      if (theme === 'grass') {
        if (resolvedTime === 'sunset') {
          ctx.fillStyle = '#C026D3';
          ctx.fillRect(0, 0, W, 34);
          ctx.fillStyle = '#F97316';
          ctx.fillRect(0, 34, W, 30);
          ctx.fillStyle = '#FDBA74';
          ctx.fillRect(0, 64, W, 28);
        } else if (resolvedTime === 'night') {
          ctx.fillStyle = '#0B1026';
          ctx.fillRect(0, 0, W, 34);
          ctx.fillStyle = '#1E1B4B';
          ctx.fillRect(0, 34, W, 30);
          ctx.fillStyle = '#312E81';
          ctx.fillRect(0, 64, W, 28);
          // Pixel Stars & Moon
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(230, 14, 10, 10);
          [24, 64, 98, 145, 188, 255].forEach((sx, i) => {
            if ((tick + i) % 8 !== 0) ctx.fillRect(sx, 8 + (i % 4) * 9, 2, 2);
          });
        } else {
          ctx.fillStyle = '#5BB5FF';
          ctx.fillRect(0, 0, W, 34);
          ctx.fillStyle = '#7EC8FF';
          ctx.fillRect(0, 34, W, 30);
          ctx.fillStyle = '#A8DEFF';
          ctx.fillRect(0, 64, W, 28);
        }

        for (const c of clouds) {
          c.x += c.speed;
          if (c.x > W + 10) c.x = -c.w - 10;
          drawPixelCloud(c.x, c.y, c.w);
        }

        ctx.fillStyle = '#6B9AC4';
        for (let i = 0; i < 4; i++) {
          const mx = i * 80 - 12;
          ctx.beginPath();
          ctx.moveTo(mx, 92);
          ctx.lineTo(mx + 46, 50);
          ctx.lineTo(mx + 92, 92);
          ctx.fill();
        }

        [8, 36, 64, 198, 226, 254].forEach((tx) => drawPixelTree(tx, 68));

        ctx.fillStyle = '#5BB344';
        ctx.fillRect(0, 90, W, 9);
        ctx.fillStyle = '#7ED957';
        ctx.fillRect(0, 99, W, 61);

        for (let gx = 6; gx < W; gx += 18) {
          const sway = Math.sin(tick * 0.12 + gx) > 0 ? 1 : 0;
          ctx.fillStyle = '#4A9C35';
          ctx.fillRect(gx + sway, 104 + (gx % 7), 2, 4);
          ctx.fillRect(gx + 3 + sway, 105 + (gx % 7), 2, 3);
          if (gx % 36 === 6) {
            ctx.fillStyle = '#FACC15';
            ctx.fillRect(gx + 8, 112 + (gx % 5), 2, 2);
          }
        }

        drawDualPlatforms('#2E6B22', '#4EA336', '#98E874');
      } else if (theme === 'forest') {
        ctx.fillStyle = '#143628';
        ctx.fillRect(0, 0, W, 96);

        ctx.fillStyle = 'rgba(254, 240, 138, 0.10)';
        ctx.beginPath();
        ctx.moveTo(50, 0);
        ctx.lineTo(90, 0);
        ctx.lineTo(135, 120);
        ctx.lineTo(75, 120);
        ctx.fill();

        [10, 48, 214, 248].forEach((tx) => {
          ctx.fillStyle = '#3E2723';
          ctx.fillRect(tx, 18, 16, 84);
          ctx.fillStyle = '#5D4037';
          ctx.fillRect(tx + 3, 18, 4, 84);
        });

        ctx.fillStyle = '#1B4D3E';
        ctx.fillRect(0, 0, W, 26);
        ctx.fillStyle = '#2D6A4F';
        for (let cx = 0; cx < W; cx += 26) {
          ctx.fillRect(cx, 15, 24, 15);
        }

        ctx.fillStyle = '#2D6A4F';
        ctx.fillRect(0, 96, W, 9);
        ctx.fillStyle = '#40916C';
        ctx.fillRect(0, 105, W, 55);

        drawDualPlatforms('#1B4332', '#2D6A4F', '#74C69D');
      } else if (theme === 'cave') {
        ctx.fillStyle = '#1F1B24';
        ctx.fillRect(0, 0, W, 94);

        ctx.fillStyle = '#332C3B';
        ctx.fillRect(0, 0, 42, 96);
        ctx.fillRect(W - 42, 0, 42, 96);
        ctx.fillStyle = '#463D52';
        [24, 68, 118, 166, 214, 248].forEach((sx, i) => {
          const sh = 18 + (i % 3) * 8;
          ctx.fillRect(sx, 0, 11, sh);
          ctx.fillRect(sx + 2, sh, 7, 6);
          ctx.fillRect(sx + 4, sh + 6, 3, 4);
        });

        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(28, 76, 4, 16);
        ctx.fillRect(34, 82, 3, 10);
        ctx.fillStyle = '#C084FC';
        ctx.fillRect(242, 74, 5, 18);

        ctx.fillStyle = '#3A3242';
        ctx.fillRect(0, 94, W, 9);
        ctx.fillStyle = '#4E4459';
        ctx.fillRect(0, 103, W, 57);

        drawDualPlatforms('#241E2B', '#3E3547', '#7A6D87');
      } else if (theme === 'water') {
        ctx.fillStyle =
          resolvedTime === 'night'
            ? '#1E1B4B'
            : resolvedTime === 'sunset'
            ? '#FB923C'
            : '#93C5FD';
        ctx.fillRect(0, 0, W, 68);
        for (const c of clouds) {
          c.x += c.speed;
          if (c.x > W + 10) c.x = -c.w - 10;
          drawPixelCloud(c.x, c.y, c.w);
        }

        // Pool / Coastal border if Misty
        if (gymType === 'Água') {
          ctx.fillStyle = '#CBD5E1';
          ctx.fillRect(0, 62, W, 12);
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(18, 52, 24, 14); // diving board
        }

        ctx.fillStyle = '#0284C7';
        ctx.fillRect(0, 72, W, 6);
        ctx.fillStyle = '#0EA5E9';
        ctx.fillRect(0, 78, W, 38);
        ctx.fillStyle = '#0369A1';
        ctx.fillRect(0, 116, W, 44);

        // Subtle shimmering water highlights
        ctx.fillStyle = 'rgba(224, 242, 254, 0.35)';
        for (let wy = 88; wy < H; wy += 18) {
          for (let wx = (wy % 36) + ((tick * 1) % 36) - 36; wx < W; wx += 56) {
            ctx.fillRect(Math.floor(wx), wy, 10, 1);
          }
        }

        drawDualPlatforms('#075985', '#0284C7', '#7DD3FC');
      } else {
        // Gym or Elite Four with Leader-specific interiors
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
        ctx.fillRect(0, 0, W, 92);

        // Spotlights
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath();
        ctx.moveTo(62, 0);
        ctx.lineTo(94, 0);
        ctx.lineTo(164, 122);
        ctx.lineTo(106, 122);
        ctx.fill();

        // Leader props
        if (gymType === 'Pedra') {
          // Boulders for Brock
          ctx.fillStyle = '#785B3E';
          ctx.fillRect(14, 68, 28, 24);
          ctx.fillRect(236, 64, 30, 28);
          ctx.fillStyle = '#A87C4F';
          ctx.fillRect(18, 64, 20, 12);
          ctx.fillRect(240, 60, 22, 12);
        } else if (gymType === 'Elétrico') {
          // Electric coils for Lt. Surge
          ctx.fillStyle = '#475569';
          ctx.fillRect(16, 30, 12, 62);
          ctx.fillRect(W - 28, 30, 12, 62);
          ctx.fillStyle = tick % 6 < 3 ? '#FACC15' : '#FEF08A';
          ctx.fillRect(14, 24, 16, 8);
          ctx.fillRect(W - 30, 24, 16, 8);
        } else if (gymType === 'Fogo') {
          // Lava pools for Blaine
          ctx.fillStyle = '#DC2626';
          ctx.fillRect(0, 86, W, 10);
          ctx.fillStyle = '#F97316';
          ctx.fillRect(10, 88, 40, 4);
          ctx.fillRect(220, 88, 45, 4);
        } else {
          ctx.fillStyle = isE4 ? '#2E236C' : '#334155';
          ctx.fillRect(14, 0, 20, 94);
          ctx.fillRect(W - 34, 0, 20, 94);
        }

        // Badge Emblem Silhouette
        ctx.fillStyle = crest;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(140, 46, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;

        // Checkered Floor
        ctx.fillStyle = isE4 ? '#2E236C' : '#334155';
        ctx.fillRect(0, 92, W, 68);
        ctx.fillStyle = isE4 ? '#4338CA' : '#475569';
        for (let fy = 96; fy < H; fy += 12) {
          for (let fx = (fy % 24 === 0 ? 0 : 18); fx < W; fx += 36) {
            ctx.fillRect(fx, fy, 18, 12);
          }
        }

        drawDualPlatforms(
          isE4 ? '#1E1B4B' : '#0F172A',
          isE4 ? '#4F46E5' : '#64748B',
          isE4 ? '#818CF8' : '#CBD5E1'
        );
      }

      for (const p of particles) {
        p.x += p.vx + Math.sin(tick * 0.1 + p.phase) * 0.12;
        p.y += p.vy;
        if (p.y > H) p.y = 0;
        if (p.y < 0) p.y = H;
        if (p.x > W) p.x = 0;
        if (p.x < 0) p.x = W;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.floor(p.x), Math.floor(p.y), p.size, p.size);
      }

      // Foreground GBA Camera Depth Silhouettes (bottom border)
      if (theme === 'grass' || theme === 'forest') {
        ctx.fillStyle = theme === 'forest' ? '#0F291E' : '#1E4620';
        for (let fx = 0; fx < W; fx += 14) {
          const sway = Math.sin(tick * 0.1 + fx) > 0 ? 1 : 0;
          ctx.fillRect(fx + sway, H - 10, 4, 10);
          ctx.fillRect(fx + 5 + sway, H - 14, 3, 14);
        }
      } else if (theme === 'cave') {
        ctx.fillStyle = '#18141C';
        ctx.fillRect(0, H - 7, 46, 7);
        ctx.fillRect(W - 52, H - 9, 52, 9);
      } else if (theme === 'water') {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (let fx = (tick % 20) - 20; fx < W; fx += 28) {
          ctx.fillRect(Math.floor(fx), H - 5, 12, 2);
        }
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
