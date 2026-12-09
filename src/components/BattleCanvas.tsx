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

    const W = 480;
    const H = 270;
    const horizonY = Math.floor(H * 0.46);

    const clouds = [
      { x: 35, y: 24, w: 62, speed: 0.14 },
      { x: 210, y: 38, w: 48, speed: 0.1 },
      { x: 370, y: 20, w: 70, speed: 0.17 },
    ];

    const stars = [
      { x: 42, y: 20, r: 1.4 },
      { x: 96, y: 36, r: 1.1 },
      { x: 158, y: 18, r: 1.5 },
      { x: 224, y: 30, r: 1.2 },
      { x: 290, y: 16, r: 1.6 },
      { x: 342, y: 40, r: 1.1 },
      { x: 446, y: 26, r: 1.3 },
    ];

    const particles: AmbientParticle[] = Array.from({ length: 16 }).map((_, i) => {
      let color = '#A7F3D0';
      if (theme === 'forest') color = i % 2 === 0 ? '#4ADE80' : '#BEF264';
      else if (theme === 'cave') color = i % 2 === 0 ? '#7DD3FC' : '#C4B5FD';
      else if (theme === 'water') color = '#E0F2FE';
      else if (theme === 'gym' || theme === 'elite-four') {
        color = gymType ? TYPE_COLORS[gymType] : '#FACC15';
      }
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx: theme === 'forest' ? 0.2 : (Math.random() - 0.5) * 0.15,
        vy: theme === 'forest' ? 0.25 : theme === 'gym' ? -0.25 : 0.1,
        size: i % 3 === 0 ? 2.4 : 1.5,
        color,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let animId = 0;
    let lastTime = 0;
    let tick = 0;

    const drawSky = () => {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      if (theme === 'cave') {
        skyGrad.addColorStop(0, '#0F172A');
        skyGrad.addColorStop(1, '#1E293B');
      } else if (theme === 'gym' || theme === 'elite-four') {
        skyGrad.addColorStop(0, '#0B132B');
        skyGrad.addColorStop(1, '#1C2541');
      } else if (resolvedTime === 'sunset') {
        skyGrad.addColorStop(0, '#4C1D95');
        skyGrad.addColorStop(0.5, '#C2410C');
        skyGrad.addColorStop(1, '#FDBA74');
      } else if (resolvedTime === 'night') {
        skyGrad.addColorStop(0, '#070B19');
        skyGrad.addColorStop(0.55, '#111B3A');
        skyGrad.addColorStop(1, '#1E315C');
      } else {
        skyGrad.addColorStop(0, '#2563EB');
        skyGrad.addColorStop(0.55, '#60A5FA');
        skyGrad.addColorStop(1, '#BAE6FD');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, horizonY + 4);

      if (theme !== 'cave' && theme !== 'gym' && theme !== 'elite-four') {
        if (resolvedTime === 'night') {
          // Twinkling stars
          stars.forEach((s, idx) => {
            const alpha = 0.45 + 0.5 * Math.sin(tick * 0.12 + idx * 1.4);
            ctx.fillStyle = `rgba(254, 249, 195, ${alpha.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
          });

          // Soft crescent moon (replaces old 8x8 yellow rectangle!)
          const mx = 398;
          const my = 32;
          const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 24);
          glow.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
          glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(mx, my, 24, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(mx, my, 10, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#0D1530';
          ctx.beginPath();
          ctx.arc(mx + 4, my - 2, 8.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Soft pixel-styled clouds
          for (const c of clouds) {
            c.x += c.speed;
            if (c.x > W + 20) c.x = -c.w - 20;
            ctx.fillStyle =
              resolvedTime === 'sunset'
                ? 'rgba(254, 215, 170, 0.82)'
                : 'rgba(255, 255, 255, 0.88)';
            ctx.beginPath();
            ctx.roundRect(c.x, c.y + 4, c.w, 10, 5);
            ctx.roundRect(c.x + 10, c.y - 2, c.w * 0.6, 10, 5);
            ctx.fill();
          }
        }
      }
    };

    const drawTree = (x: number, y: number, scale = 1) => {
      const dark = resolvedTime === 'night';
      ctx.fillStyle = dark ? '#3E2723' : '#6D4C41';
      ctx.fillRect(x - 3 * scale, y, 6 * scale, 12 * scale);

      ctx.fillStyle = dark ? '#14532D' : '#15803D';
      ctx.beginPath();
      ctx.arc(x, y - 4 * scale, 13 * scale, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = dark ? '#166534' : '#22C55E';
      ctx.beginPath();
      ctx.arc(x - 2 * scale, y - 6 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawHillsAndGround = () => {
      const isNight = resolvedTime === 'night';

      if (theme === 'water') {
        // Distant islands
        ctx.fillStyle = isNight ? '#1E3A5F' : '#3B82F6';
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.quadraticCurveTo(95, horizonY - 26, 200, horizonY);
        ctx.quadraticCurveTo(330, horizonY - 32, W, horizonY);
        ctx.closePath();
        ctx.fill();

        const waterGrad = ctx.createLinearGradient(0, horizonY, 0, H);
        waterGrad.addColorStop(0, isNight ? '#0C4A6E' : '#0284C7');
        waterGrad.addColorStop(1, isNight ? '#082F49' : '#0369A1');
        ctx.fillStyle = waterGrad;
        ctx.fillRect(0, horizonY, W, H - horizonY);

        // Gentle water ripples
        ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
        for (let i = 0; i < 8; i++) {
          const rx = ((i * 68 + tick * 0.5) % (W + 40)) - 20;
          const ry = horizonY + 18 + (i % 4) * 32;
          ctx.fillRect(rx, ry, 28, 2);
        }
      } else if (theme === 'cave') {
        // Cave stalactites & rocky floor
        ctx.fillStyle = '#1E293B';
        for (let i = 0; i < 9; i++) {
          const sx = i * 58 + 10;
          const sh = 18 + (i % 3) * 10;
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx + 18, sh);
          ctx.lineTo(sx + 36, 0);
          ctx.closePath();
          ctx.fill();
        }
        const rockGrad = ctx.createLinearGradient(0, horizonY, 0, H);
        rockGrad.addColorStop(0, '#334155');
        rockGrad.addColorStop(1, '#1E293B');
        ctx.fillStyle = rockGrad;
        ctx.fillRect(0, horizonY, W, H - horizonY);
      } else if (theme === 'gym' || theme === 'elite-four') {
        // Official Pokémon Stadium Arena Floor
        const accent = gymType ? TYPE_COLORS[gymType] : '#FACC15';
        const floorGrad = ctx.createLinearGradient(0, horizonY, 0, H);
        floorGrad.addColorStop(0, '#1E293B');
        floorGrad.addColorStop(1, '#0F172A');
        ctx.fillStyle = floorGrad;
        ctx.fillRect(0, horizonY, W, H - horizonY);

        // Stadium sidelines & Pokéball center court ring
        ctx.strokeStyle = `${accent}44`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 2);
        ctx.lineTo(W, horizonY + 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(W * 0.5, horizonY + 72, 92, 34, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // Grass / Forest rolling Kanto mountains & treeline
        ctx.fillStyle = isNight ? '#1E293B' : '#64748B';
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(75, horizonY - 38);
        ctx.lineTo(155, horizonY);
        ctx.lineTo(245, horizonY - 46);
        ctx.lineTo(340, horizonY);
        ctx.lineTo(415, horizonY - 34);
        ctx.lineTo(W, horizonY);
        ctx.closePath();
        ctx.fill();

        // Rolling green mid-hills
        ctx.fillStyle = isNight ? '#134E4A' : '#16A34A';
        ctx.beginPath();
        ctx.moveTo(0, horizonY + 4);
        ctx.quadraticCurveTo(120, horizonY - 18, 240, horizonY + 2);
        ctx.quadraticCurveTo(360, horizonY - 16, W, horizonY + 4);
        ctx.lineTo(W, horizonY + 12);
        ctx.lineTo(0, horizonY + 12);
        ctx.closePath();
        ctx.fill();

        const groundGrad = ctx.createLinearGradient(0, horizonY, 0, H);
        if (theme === 'forest') {
          groundGrad.addColorStop(0, isNight ? '#14532D' : '#15803D');
          groundGrad.addColorStop(1, isNight ? '#052E16' : '#166534');
        } else {
          groundGrad.addColorStop(0, isNight ? '#15803D' : '#4ADE80');
          groundGrad.addColorStop(0.4, isNight ? '#166534' : '#22C55E');
          groundGrad.addColorStop(1, isNight ? '#14532D' : '#16A34A');
        }
        ctx.fillStyle = groundGrad;
        ctx.fillRect(0, horizonY, W, H - horizonY);

        // Diagonal GBA battle path stripe
        ctx.fillStyle = isNight
          ? 'rgba(255, 255, 255, 0.04)'
          : 'rgba(254, 243, 199, 0.18)';
        ctx.beginPath();
        ctx.moveTo(W * 0.58, horizonY);
        ctx.lineTo(W * 0.82, horizonY);
        ctx.lineTo(W * 0.42, H);
        ctx.lineTo(W * 0.12, H);
        ctx.closePath();
        ctx.fill();

        // Treeline along horizon
        const treeXs =
          theme === 'forest'
            ? [24, 58, 92, 130, 345, 382, 420, 456]
            : [32, 74, 376, 424, 460];
        for (const tx of treeXs) {
          drawTree(tx, horizonY - 4, theme === 'forest' ? 1.15 : 0.95);
        }

        // Subtle grass tufts
        ctx.fillStyle = isNight ? 'rgba(74, 222, 128, 0.18)' : 'rgba(21, 128, 61, 0.28)';
        const tufts = [
          [56, 160],
          [110, 184],
          [210, 152],
          [270, 206],
          [390, 194],
          [432, 232],
        ];
        for (const [gx, gy] of tufts) {
          ctx.fillRect(gx, gy, 3, 6);
          ctx.fillRect(gx + 5, gy + 1, 3, 5);
        }
      }
    };

    const render = (now: number) => {
      if (now - lastTime >= 50) {
        lastTime = now;
        tick++;
        ctx.clearRect(0, 0, W, H);
        drawSky();
        drawHillsAndGround();

        // Ambient floating particles
        for (const p of particles) {
          p.x += p.vx + Math.sin(tick * 0.05 + p.phase) * 0.12;
          p.y += p.vy;
          if (p.x < 0) p.x = W;
          if (p.x > W) p.x = 0;
          if (p.y < 0) p.y = H;
          if (p.y > H) p.y = 0;

          ctx.fillStyle = p.color;
          ctx.globalAlpha = 0.55;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [theme, gymType, timeOfDay]);

  return (
    <canvas
      ref={canvasRef}
      width={480}
      height={270}
      className="battle-pixel-canvas"
      aria-hidden="true"
    />
  );
};
