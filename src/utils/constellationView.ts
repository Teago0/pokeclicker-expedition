/*
 * Enquadramento inicial da Constelação (skill tree).
 *
 * A camada do mundo é posicionada com left/top 50% e
 * translate(-50%, -50%) scale(zoom): com pan {0,0} o centro do mundo
 * coincide exatamente com o centro do canvas em qualquer zoom.
 * O zoom inicial é o maior que ainda enquadra o mundo inteiro
 * (com respiro), limitado para os nomes seguirem legíveis.
 */
export const CONSTELLATION_WORLD_W = 900;
export const CONSTELLATION_WORLD_H = 700;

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
  return Math.min(0.78, Math.max(0.38, +fit.toFixed(2)));
}

/** Centro do mundo projetado no canvas (pan/zoom aplicados). */
export function constellationWorldCenterOnCanvas(
  canvasWidth: number,
  canvasHeight: number,
  pan: { x: number; y: number }
): { x: number; y: number } {
  return { x: canvasWidth / 2 + pan.x, y: canvasHeight / 2 + pan.y };
}
