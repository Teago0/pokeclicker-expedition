/*
 * Enquadramento e zoom da Constelação (skill tree).
 *
 * A camada do mundo é posicionada com left/top 50% e
 * translate(-50%, -50%) translate(pan) scale(zoom): com pan {0,0} o centro
 * do mundo coincide exatamente com o centro do canvas em qualquer zoom.
 * Um ponto do mundo a (dx, dy) do centro dele aparece no canvas em
 * centroDoCanvas + pan + zoom * (dx, dy) — é essa relação que permite
 * ancorar o zoom do scroll no cursor.
 */
export const CONSTELLATION_WORLD_W = 900;
export const CONSTELLATION_WORLD_H = 700;
export const CONSTELLATION_MIN_ZOOM = 0.38;
export const CONSTELLATION_MAX_ZOOM = 1.6;
export const CONSTELLATION_PAN_LIMIT_X = 560;
export const CONSTELLATION_PAN_LIMIT_Y = 440;

export interface ConstellationView {
  zoom: number;
  pan: { x: number; y: number };
}

export function clampConstellationZoom(zoom: number): number {
  return Math.min(CONSTELLATION_MAX_ZOOM, Math.max(CONSTELLATION_MIN_ZOOM, zoom));
}

export function clampConstellationPan(pan: { x: number; y: number }): {
  x: number;
  y: number;
} {
  return {
    x: Math.min(CONSTELLATION_PAN_LIMIT_X, Math.max(-CONSTELLATION_PAN_LIMIT_X, pan.x)),
    y: Math.min(CONSTELLATION_PAN_LIMIT_Y, Math.max(-CONSTELLATION_PAN_LIMIT_Y, pan.y)),
  };
}

export function computeConstellationFitZoom(
  canvasWidth: number,
  canvasHeight: number,
  worldWidth: number = CONSTELLATION_WORLD_W,
  worldHeight: number = CONSTELLATION_WORLD_H
): number {
  if (canvasWidth <= 0 || canvasHeight <= 0) return 0.72;
  const fit = Math.min(
    canvasWidth / (worldWidth + 40),
    canvasHeight / (worldHeight + 40)
  );
  return Math.min(0.78, Math.max(CONSTELLATION_MIN_ZOOM, +fit.toFixed(2)));
}

/** Centro do mundo projetado no canvas (pan/zoom aplicados). */
export function constellationWorldCenterOnCanvas(
  canvasWidth: number,
  canvasHeight: number,
  pan: { x: number; y: number }
): { x: number; y: number } {
  return { x: canvasWidth / 2 + pan.x, y: canvasHeight / 2 + pan.y };
}

/**
 * Normaliza o deltaY de um evento wheel para "pixels" aproximados:
 * deltaMode 1 = linhas (Firefox), 2 = páginas. Sem isso, um notch no
 * Firefox (3 linhas) quase não daria zoom e um de página explodiria.
 */
export function normalizeConstellationWheelDelta(
  deltaY: number,
  deltaMode: number
): number {
  if (deltaMode === 1) return deltaY * 16;
  if (deltaMode === 2) return deltaY * 400;
  return deltaY;
}

/**
 * Zoom pelo scroll ancorado no cursor: o ponto da árvore sob o mouse
 * continua sob o mouse. `cursor` é a posição do mouse em relação ao
 * centro do canvas. O fator é exponencial no delta (proporcional para
 * trackpad, um notch de mouse ≈ +20%); Ctrl+scroll/pinch de trackpad
 * chega com deltas bem menores, então usa sensibilidade maior.
 * Zoom e pan respeitam os mesmos limites dos botões/arrastar.
 */
export function zoomConstellationAtCursor(
  view: ConstellationView,
  cursor: { x: number; y: number },
  deltaY: number,
  deltaMode: number = 0,
  ctrlKey: boolean = false
): ConstellationView {
  const delta = normalizeConstellationWheelDelta(deltaY, deltaMode);
  if (!delta) return view;
  const sensitivity = ctrlKey ? 0.009 : 0.0018;
  // Teto por evento: evita salto brusco com delta de página/trackpad rápido.
  const exponent = Math.min(0.45, Math.max(-0.45, -delta * sensitivity));
  const zoom = clampConstellationZoom(view.zoom * Math.exp(exponent));
  const ratio = zoom / view.zoom;
  const pan = clampConstellationPan({
    x: cursor.x - ratio * (cursor.x - view.pan.x),
    y: cursor.y - ratio * (cursor.y - view.pan.y),
  });
  return { zoom, pan };
}
