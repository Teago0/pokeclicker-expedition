import React, { useEffect, useRef } from 'react';
import { TYPE_COLORS } from '../data/kantoPokedex';
import type { PokemonType, RouteTheme } from '../types/game';

interface BattleCanvasProps {
  theme: RouteTheme;
  gymType?: PokemonType;
  timeOfDay?: 'auto' | 'day' | 'sunset' | 'night';
  routeId?: string;
  accentColor?: string;
  reducedMotion?: boolean;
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

/**
 * Cenário em camadas da arena (2026-12-09): céu → silhuetas distantes →
 * props de meio-termo nas bordas → chão em perspectiva → partículas.
 * Pilar dos Céus tem cena própria (torre, mar de nuvens, pilares
 * quebrados); ginásios viram salões com banners/holofotes — sem a antiga
 * elipse central vazia nem a linha genérica no horizonte.
 */
export const BattleCanvas: React.FC<BattleCanvasProps> = ({
  theme,
  gymType,
  timeOfDay = 'auto',
  routeId,
  accentColor,
  reducedMotion = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isSkyPillar = routeId === 'hoenn-sky-pillar';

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
    const isNight = resolvedTime === 'night';
    const accent = accentColor || (gymType ? TYPE_COLORS[gymType] : '#FACC15');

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
      { x: 42, y: 20, r: 1.4 }, { x: 96, y: 36, r: 1.1 }, { x: 158, y: 18, r: 1.5 },
      { x: 224, y: 30, r: 1.2 }, { x: 290, y: 16, r: 1.6 }, { x: 342, y: 40, r: 1.1 },
      { x: 446, y: 26, r: 1.3 }, { x: 70, y: 58, r: 1 }, { x: 410, y: 64, r: 1.2 },
    ];

    const particles: AmbientParticle[] = Array.from({ length: 18 }).map((_, i) => {
      let color = '#A7F3D0';
      if (isSkyPillar) color = i % 2 === 0 ? '#6EE7B7' : '#FDE68A';
      else if (theme === 'forest') color = i % 2 === 0 ? '#4ADE80' : '#BEF264';
      else if (theme === 'cave') color = i % 2 === 0 ? '#7DD3FC' : '#C4B5FD';
      else if (theme === 'water') color = '#E0F2FE';
      else if (theme === 'gym' || theme === 'elite-four') color = accent;
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        vx: isSkyPillar ? 0.55 : theme === 'forest' ? 0.2 : (Math.random() - 0.5) * 0.15,
        vy: theme === 'forest' ? 0.25 : theme === 'gym' ? -0.22 : 0.08,
        size: i % 3 === 0 ? 2.4 : 1.5,
        color,
        phase: Math.random() * Math.PI * 2,
      };
    });

    let animId = 0;
    let lastTime = 0;
    let tick = 0;

    const poly = (pts: Array<[number, number]>, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
    };
    const ellipse = (x: number, y: number, rx: number, ry: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    const cloudPuff = (x: number, y: number, w: number, fill: string) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(x, y + 4, w, 10, 5);
      ctx.roundRect(x + 10, y - 2, w * 0.6, 10, 5);
      ctx.fill();
    };

    const drawSky = () => {
      const g = ctx.createLinearGradient(0, 0, 0, horizonY + 30);
      if (isSkyPillar) {
        g.addColorStop(0, '#0B1D3A');
        g.addColorStop(0.55, '#155E63');
        g.addColorStop(1, '#A7F3D0');
      } else if (theme === 'cave') {
        g.addColorStop(0, '#070D1A');
        g.addColorStop(1, '#1E293B');
      } else if (theme === 'elite-four') {
        g.addColorStop(0, '#1E1033');
        g.addColorStop(1, '#3B2160');
      } else if (theme === 'gym') {
        g.addColorStop(0, '#101A33');
        g.addColorStop(1, '#24365E');
      } else if (resolvedTime === 'sunset') {
        g.addColorStop(0, '#4C1D95');
        g.addColorStop(0.5, '#C2410C');
        g.addColorStop(1, '#FDBA74');
      } else if (isNight) {
        g.addColorStop(0, '#070B19');
        g.addColorStop(0.55, '#111B3A');
        g.addColorStop(1, '#1E315C');
      } else {
        g.addColorStop(0, '#2563EB');
        g.addColorStop(0.55, '#60A5FA');
        g.addColorStop(1, '#BAE6FD');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, horizonY + 6);

      const showCelestial =
        isSkyPillar || (theme !== 'cave' && theme !== 'gym' && theme !== 'elite-four');
      if (!showCelestial) return;

      if (isNight || isSkyPillar) {
        stars.forEach((s, idx) => {
          const alpha = 0.4 + 0.5 * Math.abs(Math.sin(tick * 0.06 + idx * 1.4));
          ctx.fillStyle = `rgba(254, 249, 195, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();
        });
        const mx = isSkyPillar ? 62 : 398;
        const my = 34;
        const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 26);
        glow.addColorStop(0, 'rgba(254, 240, 138, 0.4)');
        glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mx, my, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(mx, my, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isSkyPillar ? '#0E2A44' : '#0D1530';
        ctx.beginPath();
        ctx.arc(mx + 4, my - 2, 8.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const sx = 408;
        const sy = 36;
        const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 34);
        glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
        glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, sy, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(sx, sy, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!isSkyPillar) {
        for (const c of clouds) {
          c.x += reducedMotion ? 0 : c.speed;
          if (c.x > W + 20) c.x = -c.w - 20;
          cloudPuff(
            c.x,
            c.y,
            c.w,
            resolvedTime === 'sunset' ? 'rgba(254,215,170,0.82)' : 'rgba(255,255,255,0.85)'
          );
        }
      }
    };

    const drawTree = (x: number, y: number, scale = 1) => {
      ctx.fillStyle = isNight ? '#3E2723' : '#6D4C41';
      ctx.fillRect(x - 3 * scale, y, 6 * scale, 12 * scale);
      ctx.fillStyle = isNight ? '#14532D' : '#15803D';
      ctx.beginPath();
      ctx.arc(x, y - 4 * scale, 13 * scale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isNight ? '#166534' : '#22C55E';
      ctx.beginPath();
      ctx.arc(x - 2 * scale, y - 6 * scale, 9 * scale, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawSkyPillar = () => {
      // Aurora esmeralda
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = `rgba(52, 211, 153, ${0.1 - i * 0.025})`;
        ctx.beginPath();
        const off = Math.sin(tick * 0.02 + i) * 10;
        ctx.moveTo(-20, 26 + i * 14);
        ctx.quadraticCurveTo(W * 0.4, 6 + i * 12 + off, W + 20, 34 + i * 14);
        ctx.lineTo(W + 20, 52 + i * 14);
        ctx.quadraticCurveTo(W * 0.4, 30 + i * 12 + off, -20, 48 + i * 14);
        ctx.closePath();
        ctx.fill();
      }
      // Torre de pedra ao fundo (deslocada do centro)
      poly([[356, horizonY + 8], [368, 44], [392, 30], [416, 44], [428, horizonY + 8]], 'rgba(30,41,59,0.92)');
      poly([[368, 44], [392, 30], [416, 44], [408, 58], [376, 58]], 'rgba(51,65,85,0.95)');
      ctx.fillStyle = 'rgba(110,231,183,0.85)';
      ctx.fillRect(388, 72, 8, 14);
      ctx.fillRect(388, 104, 8, 12);
      // Pilares quebrados nas bordas
      const pillar = (x: number, h: number, broken: boolean) => {
        ctx.fillStyle = '#475569';
        ctx.fillRect(x, horizonY + 26 - h, 18, h);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(x - 3, horizonY + 26 - h, 24, 8);
        ctx.fillRect(x - 3, horizonY + 18, 24, 8);
        ctx.strokeStyle = 'rgba(15,23,42,0.5)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 5, horizonY + 30 - h);
        ctx.lineTo(x + 5, horizonY + 18);
        ctx.moveTo(x + 13, horizonY + 30 - h);
        ctx.lineTo(x + 13, horizonY + 18);
        ctx.stroke();
        if (broken) poly([[x - 3, horizonY + 26 - h], [x + 10, horizonY + 14 - h], [x + 21, horizonY + 26 - h]], '#64748B');
      };
      pillar(18, 92, true);
      pillar(52, 58, false);
      pillar(438, 74, true);
      // Rochas flutuantes
      const bob = reducedMotion ? 0 : Math.sin(tick * 0.05) * 3;
      poly([[96, 78 + bob], [122, 70 + bob], [132, 84 + bob], [112, 96 + bob]], 'rgba(71,85,105,0.9)');
      poly([[318, 58 - bob], [338, 52 - bob], [344, 64 - bob], [328, 72 - bob]], 'rgba(71,85,105,0.8)');
      // Mar de nuvens abaixo do horizonte (altura!)
      const sea = ctx.createLinearGradient(0, horizonY, 0, H);
      sea.addColorStop(0, '#CFFAFE');
      sea.addColorStop(0.45, '#7DD3FC');
      sea.addColorStop(1, '#1E3A5F');
      ctx.fillStyle = sea;
      ctx.fillRect(0, horizonY + 18, W, H - horizonY);
      for (let i = 0; i < 9; i++) {
        const cx = ((i * 67 + (reducedMotion ? 0 : tick * 0.35)) % (W + 90)) - 45;
        ellipse(cx, horizonY + 30 + (i % 3) * 16, 52, 13, 'rgba(255,255,255,0.75)');
        ellipse(cx + 24, horizonY + 24 + (i % 3) * 16, 34, 10, 'rgba(255,255,255,0.6)');
      }
      // Topo de pedra rachado onde os Pokémon lutam
      poly(
        [[40, H], [86, horizonY + 34], [210, horizonY + 24], [330, horizonY + 28], [428, horizonY + 40], [452, H]],
        '#334155'
      );
      poly(
        [[86, horizonY + 34], [210, horizonY + 24], [330, horizonY + 28], [428, horizonY + 40], [400, horizonY + 58], [120, horizonY + 56]],
        '#475569'
      );
      ctx.strokeStyle = 'rgba(110,231,183,0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(150, horizonY + 44);
      ctx.lineTo(196, horizonY + 62);
      ctx.lineTo(238, horizonY + 54);
      ctx.moveTo(300, horizonY + 42);
      ctx.lineTo(332, horizonY + 66);
      ctx.stroke();
      // Triângulo Δ sutil no piso
      ctx.strokeStyle = 'rgba(253,224,71,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(240, horizonY + 52);
      ctx.lineTo(262, horizonY + 86);
      ctx.lineTo(218, horizonY + 86);
      ctx.closePath();
      ctx.stroke();
    };

    const drawGymHall = (elite: boolean) => {
      // Parede do fundo com janelas altas
      const wall = ctx.createLinearGradient(0, 0, 0, horizonY + 10);
      wall.addColorStop(0, elite ? '#241243' : '#16233F');
      wall.addColorStop(1, elite ? '#3B2160' : '#2A3F66');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, W, horizonY + 10);
      for (let i = 0; i < 5; i++) {
        const wx = 36 + i * 96;
        ctx.fillStyle = elite ? 'rgba(250,204,21,0.2)' : `${accent}33`;
        ctx.beginPath();
        ctx.roundRect(wx, 18, 44, 86, 20);
        ctx.fill();
        ctx.strokeStyle = elite ? 'rgba(250,204,21,0.55)' : `${accent}88`;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(wx + 22, 18);
        ctx.lineTo(wx + 22, 104);
        ctx.stroke();
      }
      // Brasão na parede (atrás, não no piso)
      ctx.strokeStyle = elite ? '#FACC15' : accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(W / 2, 62, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(W / 2 - 30, 62);
      ctx.lineTo(W / 2 + 30, 62);
      ctx.stroke();
      ctx.fillStyle = elite ? '#FACC15' : accent;
      ctx.beginPath();
      ctx.arc(W / 2, 62, 7, 0, Math.PI * 2);
      ctx.fill();
      // Banners laterais na cor do tipo
      for (const bx of [8, W - 34]) {
        poly([[bx, 8], [bx + 26, 8], [bx + 26, 96], [bx + 13, 82], [bx, 96]], elite ? '#7C3AED' : accent);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(bx + 13, 34, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      // Holofotes
      for (const hx of [70, W - 70]) {
        const cone = ctx.createLinearGradient(hx, 0, W / 2, horizonY + 70);
        cone.addColorStop(0, 'rgba(254,240,138,0.28)');
        cone.addColorStop(1, 'rgba(254,240,138,0)');
        ctx.fillStyle = cone;
        poly([[hx - 8, 0], [hx + 8, 0], [W / 2 + (hx < W / 2 ? -40 : 90), horizonY + 84], [W / 2 + (hx < W / 2 ? -130 : 10), horizonY + 84]], 'rgba(254,240,138,0.1)');
      }
      if (elite) {
        // Escadaria solene ao fundo
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i % 2 ? '#2E1A52' : '#3B2160';
          ctx.fillRect(150 - i * 26, horizonY - 6 + i * 9, 180 + i * 52, 9);
        }
      }
      // Piso em perspectiva com tábuas convergindo (sem elipse/linha reta)
      const floor = ctx.createLinearGradient(0, horizonY, 0, H);
      floor.addColorStop(0, elite ? '#2A1B4A' : '#24365E');
      floor.addColorStop(1, elite ? '#150B2E' : '#0F1B33');
      ctx.fillStyle = floor;
      ctx.fillRect(0, horizonY + 8, W, H - horizonY);
      ctx.strokeStyle = elite ? 'rgba(250,204,21,0.35)' : `${accent}55`;
      ctx.lineWidth = 2;
      for (let i = -4; i <= 4; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * 26, horizonY + 10);
        ctx.lineTo(W / 2 + i * 92, H);
        ctx.stroke();
      }
      for (let i = 1; i <= 3; i++) {
        const y = horizonY + 10 + i * i * 13;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      // Tapete central do desafio
      poly(
        [[W / 2 - 74, horizonY + 26], [W / 2 + 74, horizonY + 26], [W / 2 + 128, H], [W / 2 - 128, H]],
        elite ? 'rgba(124,58,237,0.28)' : `${accent}2E`
      );
    };

    const drawGround = () => {
      if (isSkyPillar) return drawSkyPillar();
      if (theme === 'gym') return drawGymHall(false);
      if (theme === 'elite-four') return drawGymHall(true);

      if (theme === 'water') {
        poly([[0, horizonY], [90, horizonY - 30], [200, horizonY], [320, horizonY - 36], [W, horizonY]], isNight ? '#1E3A5F' : '#0E7490');
        drawTree(96, horizonY - 16, 0.8);
        drawTree(330, horizonY - 20, 0.9);
        const g = ctx.createLinearGradient(0, horizonY, 0, H);
        g.addColorStop(0, isNight ? '#0C4A6E' : '#0284C7');
        g.addColorStop(1, isNight ? '#082F49' : '#075985');
        ctx.fillStyle = g;
        ctx.fillRect(0, horizonY, W, H - horizonY);
        ctx.fillStyle = 'rgba(186,230,253,0.3)';
        for (let i = 0; i < 10; i++) {
          const rx = ((i * 61 + (reducedMotion ? 0 : tick * 0.6)) % (W + 40)) - 20;
          ctx.fillRect(rx, horizonY + 16 + (i % 4) * 30, 30, 2);
        }
        // Deque de madeira nas bordas
        ctx.fillStyle = '#92400E';
        poly([[0, H], [0, H - 34], [120, H - 18], [150, H]], '#78350F');
        poly([[W, H], [W, H - 30], [372, H - 16], [342, H]], '#78350F');
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(6 + i * 34, H - 32 + i * 4);
          ctx.lineTo(30 + i * 34, H);
          ctx.stroke();
        }
        return;
      }

      if (theme === 'cave') {
        // Silhuetas rochosas + estalactites em duas camadas
        poly([[0, horizonY + 10], [60, 60], [130, horizonY + 10], [240, 44], [350, horizonY + 10], [430, 66], [W, horizonY + 10]], '#111C2E');
        ctx.fillStyle = '#1E293B';
        for (let i = 0; i < 9; i++) {
          const sx = i * 58 + 6;
          const sh = 26 + (i % 3) * 16;
          poly([[sx, 0], [sx + 17, sh], [sx + 34, 0]], i % 2 ? '#24344D' : '#1E293B');
        }
        const g = ctx.createLinearGradient(0, horizonY, 0, H);
        g.addColorStop(0, '#334155');
        g.addColorStop(1, '#141E30');
        ctx.fillStyle = g;
        ctx.fillRect(0, horizonY, W, H - horizonY);
        // Cristais brilhantes nos cantos
        const crystal = (x: number, y: number, h: number, color: string) => {
          poly([[x, y], [x + 7, y - h], [x + 14, y]], color);
          poly([[x + 10, y], [x + 18, y - h * 0.6], [x + 24, y]], color);
        };
        crystal(24, horizonY + 64, 46, 'rgba(56,189,248,0.85)');
        crystal(52, horizonY + 78, 30, 'rgba(167,139,250,0.85)');
        crystal(W - 62, horizonY + 70, 52, 'rgba(167,139,250,0.85)');
        crystal(W - 34, horizonY + 84, 32, 'rgba(56,189,248,0.8)');
        ellipse(W / 2, horizonY + 96, 120, 16, 'rgba(56,189,248,0.12)');
        return;
      }

      // Grass / Forest
      poly(
        [[0, horizonY], [75, horizonY - 42], [155, horizonY], [245, horizonY - 50], [340, horizonY], [415, horizonY - 36], [W, horizonY]],
        isNight ? '#1E293B' : '#64748B'
      );
      poly([[58, horizonY - 34], [75, horizonY - 42], [92, horizonY - 34], [82, horizonY - 28], [68, horizonY - 28]], 'rgba(255,255,255,0.85)');
      poly([[226, horizonY - 41], [245, horizonY - 50], [264, horizonY - 41], [252, horizonY - 34], [238, horizonY - 34]], 'rgba(255,255,255,0.85)');
      ctx.fillStyle = isNight ? '#134E4A' : '#16A34A';
      ctx.beginPath();
      ctx.moveTo(0, horizonY + 4);
      ctx.quadraticCurveTo(120, horizonY - 20, 240, horizonY + 2);
      ctx.quadraticCurveTo(360, horizonY - 18, W, horizonY + 4);
      ctx.lineTo(W, horizonY + 14);
      ctx.lineTo(0, horizonY + 14);
      ctx.closePath();
      ctx.fill();
      const g = ctx.createLinearGradient(0, horizonY, 0, H);
      if (theme === 'forest') {
        g.addColorStop(0, isNight ? '#14532D' : '#15803D');
        g.addColorStop(1, isNight ? '#052E16' : '#14532D');
      } else {
        g.addColorStop(0, isNight ? '#15803D' : '#4ADE80');
        g.addColorStop(0.4, isNight ? '#166534' : '#22C55E');
        g.addColorStop(1, isNight ? '#14532D' : '#15803D');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, horizonY + 8, W, H - horizonY);
      // Caminho de terra
      poly(
        [[W * 0.58, horizonY + 8], [W * 0.8, horizonY + 8], [W * 0.44, H], [W * 0.14, H]],
        isNight ? 'rgba(255,255,255,0.05)' : 'rgba(254,243,199,0.35)'
      );
      const treeXs = theme === 'forest' ? [22, 56, 92, 128, 348, 384, 420, 456] : [30, 72, 378, 424, 458];
      for (const tx of treeXs) drawTree(tx, horizonY - 2, theme === 'forest' ? 1.25 : 0.95);
      if (theme === 'forest') {
        // Troncos laterais + copa + raios de luz
        ctx.fillStyle = 'rgba(20,40,24,0.9)';
        ctx.fillRect(0, 0, 26, H);
        ctx.fillRect(W - 26, 0, 26, H);
        ellipse(60, 6, 110, 34, 'rgba(20,83,45,0.95)');
        ellipse(W - 60, 6, 110, 34, 'rgba(20,83,45,0.95)');
        ellipse(W / 2, -8, 150, 30, 'rgba(22,101,52,0.85)');
        ctx.fillStyle = 'rgba(254,240,138,0.1)';
        poly([[150, 0], [196, 0], [250, H], [170, H]], 'rgba(254,240,138,0.08)');
        poly([[300, 0], [330, 0], [380, H], [320, H]], 'rgba(254,240,138,0.07)');
      } else {
        // Cerca + flores
        ctx.fillStyle = isNight ? '#57534E' : '#A16207';
        for (let i = 0; i < 6; i++) ctx.fillRect(18 + i * 26, horizonY + 26, 5, 20);
        ctx.fillRect(14, horizonY + 32, 150, 4);
        const flowerColors = ['#F472B6', '#FDE047', '#FFFFFF', '#FB923C'];
        for (let i = 0; i < 14; i++) {
          ctx.fillStyle = flowerColors[i % flowerColors.length];
          ctx.beginPath();
          ctx.arc(30 + ((i * 71) % 420), horizonY + 52 + ((i * 37) % 76), 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = isNight ? 'rgba(74,222,128,0.2)' : 'rgba(21,128,61,0.3)';
      for (const [gx, gy] of [[56, 176], [110, 200], [210, 166], [270, 222], [390, 208], [432, 240]]) {
        ctx.fillRect(gx, gy, 3, 7);
        ctx.fillRect(gx + 5, gy + 1, 3, 6);
      }
    };

    const renderFrame = () => {
      tick++;
      ctx.clearRect(0, 0, W, H);
      drawSky();
      drawGround();
      for (const p of particles) {
        if (!reducedMotion) {
          p.x += p.vx + Math.sin(tick * 0.05 + p.phase) * 0.12;
          p.y += p.vy;
          if (p.x < 0) p.x = W;
          if (p.x > W) p.x = 0;
          if (p.y < 0) p.y = H;
          if (p.y > H) p.y = 0;
        }
        ctx.fillStyle = p.color;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    };

    if (reducedMotion) {
      renderFrame();
      return;
    }
    const render = (nowMs: number) => {
      if (nowMs - lastTime >= 50) {
        lastTime = nowMs;
        renderFrame();
      }
      animId = window.requestAnimationFrame(render);
    };
    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [theme, gymType, timeOfDay, routeId, accentColor, reducedMotion, isSkyPillar]);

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
