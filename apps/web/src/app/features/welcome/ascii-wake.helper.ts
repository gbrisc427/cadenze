/**
 * Zonas geometricas del logotipo oficial de CADENZE (`apps/web/public/logo.svg`).
 */
export type LogoZone = 'outside' | 'outer-disc' | 'outer-ring' | 'inner-disc' | 'c-glyph';

/**
 * Muestra halftone SDF de una celda del logotipo circular de CADENZE.
 */
export interface LogoCellSample {
  zone: LogoZone;
  dotScale: number;
}

/**
 * Muestra de la superficie de agua halftone a pantalla completa.
 */
export interface WaterWaveSample {
  height: number;
  centerAttenuation: number;
}

/**
 * Onda radial expansiva disparada al pulsar el lienzo ASCII Wake.
 */
export interface RippleRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  strength: number;
  bandWidth: number;
  delay: number;
}

/**
 * Parametros para generar un tren realista de anillos concentricos de agua.
 */
export interface WaterRippleTrainOptions {
  maxRadius: number;
  speed: number;
  strength: number;
  bandWidth?: number;
  count?: number;
  delayStepScale?: number;
}

/**
 * Estado mutable de una rejilla termica Bencho ASCII Wake.
 */
export interface AsciiWakeGrid {
  cols: number;
  rows: number;
  heat: Float32Array;
  rings: RippleRing[];
  pointerX: number | null;
  pointerY: number | null;
}

const MAX_ACTIVE_RINGS = 20;
const TWO_PI = Math.PI * 2;
const IDLE_HEAT_EPSILON = 0.004;

const RIPPLE_DELAYS = [0, 0.22, 0.46, 0.72] as const;
const RIPPLE_WIDTH_SCALES = [1, 0.76, 0.58, 0.45] as const;
const RIPPLE_STRENGTH_SCALES = [1, 0.78, 0.58, 0.4] as const;

const ASCII_WAKE_RAMP = [':', '-', '=', '+', '*', '#', '%', '@'] as const;

function normalizeAngleRad(y: number, x: number): number {
  const angle = Math.atan2(y, x);
  return angle < 0 ? angle + TWO_PI : angle;
}

function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Interpolacion cubica suave entre `edge0` y `edge1`.
 */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const span = edge1 - edge0;
  if (span === 0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / span);
  return t * t * (3 - 2 * t);
}

/**
 * Clasifica una coordenada normalizada `[-1, 1]` segun las capas exactas de `logo.svg`.
 */
export function classifyCadenzeLogoCell(nx: number, ny: number): LogoZone {
  const r = Math.hypot(nx, ny);
  if (r > 1.0) {
    return 'outside';
  }

  const rc = Math.hypot(nx - 0.018, ny);
  if (Math.abs(rc - 0.41) <= 0.137) {
    const thetaC = normalizeAngleRad(ny, nx - 0.018);
    if (thetaC >= 0.418 && thetaC <= 5.156) {
      return 'c-glyph';
    }
  }

  if (r <= 0.724) {
    return 'inner-disc';
  }

  if (Math.abs(r - 0.879) <= 0.052) {
    const theta = normalizeAngleRad(ny, nx);
    const inArc1 = theta >= 2.265 && theta <= 3.664;
    const inArc2 = theta >= 4.019 || theta <= 1.286;
    const inArc3 = theta >= 1.922 && theta <= 2.037;
    if (inArc1 || inArc2 || inArc3) {
      return 'outer-ring';
    }
  }

  return 'outer-disc';
}

/**
 * Devuelve la zona y escala de punto halftone suavizada (SDF) para una celda del logo.
 * Fuera del circulo unitario (`r > 1.0`) siempre devuelve `dotScale: 0`.
 */
export function sampleCadenzeLogoCell(nx: number, ny: number): LogoCellSample {
  const r = Math.hypot(nx, ny);
  if (r > 1.0) {
    return { zone: 'outside', dotScale: 0 };
  }

  const rc = Math.hypot(nx - 0.018, ny);
  if (Math.abs(rc - 0.41) <= 0.137) {
    const thetaC = normalizeAngleRad(ny, nx - 0.018);
    if (thetaC >= 0.418 && thetaC <= 5.156) {
      return { zone: 'c-glyph', dotScale: 0.22 };
    }
  }

  if (r <= 0.724) {
    const innerFade = clamp01((0.724 - r) / 0.06);
    return { zone: 'inner-disc', dotScale: 0.52 + 0.44 * innerFade };
  }

  if (Math.abs(r - 0.879) <= 0.052) {
    const theta = normalizeAngleRad(ny, nx);
    const inArc1 = theta >= 2.265 && theta <= 3.664;
    const inArc2 = theta >= 4.019 || theta <= 1.286;
    const inArc3 = theta >= 1.922 && theta <= 2.037;
    if (inArc1 || inArc2 || inArc3) {
      const ringCore = 1 - Math.abs(r - 0.879) / 0.052;
      return { zone: 'outer-ring', dotScale: 0.46 + 0.46 * ringCore };
    }
  }

  const edgeFade = clamp01((1.0 - r) / 0.08);
  return { zone: 'outer-disc', dotScale: 0.28 + 0.28 * edgeFade };
}

/**
 * Crea una rejilla ASCII Wake vacia.
 */
export function createAsciiWakeGrid(cols: number, rows: number): AsciiWakeGrid {
  const safeCols = Math.max(1, Math.floor(cols));
  const safeRows = Math.max(1, Math.floor(rows));
  return {
    cols: safeCols,
    rows: safeRows,
    heat: new Float32Array(safeCols * safeRows),
    rings: [],
    pointerX: null,
    pointerY: null,
  };
}

/**
 * Inyecta calor a lo largo del segmento del puntero para mantener una estela continua.
 */
export function injectPointerWake(
  grid: AsciiWakeGrid,
  x: number,
  y: number,
  prevX: number | null,
  prevY: number | null,
  radius: number,
  strength: number,
): void {
  const safeRadius = Math.max(0.5, radius);
  const startX = prevX ?? x;
  const startY = prevY ?? y;
  const dx = x - startX;
  const dy = y - startY;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / Math.max(0.6, safeRadius * 0.45)));

  const minCol = Math.max(0, Math.floor(Math.min(startX, x) - safeRadius));
  const maxCol = Math.min(grid.cols - 1, Math.ceil(Math.max(startX, x) + safeRadius));
  const minRow = Math.max(0, Math.floor(Math.min(startY, y) - safeRadius));
  const maxRow = Math.min(grid.rows - 1, Math.ceil(Math.max(startY, y) + safeRadius));

  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 1 : s / steps;
    const px = startX + dx * t;
    const py = startY + dy * t;

    for (let row = minRow; row <= maxRow; row++) {
      const rowOffset = row * grid.cols;
      for (let col = minCol; col <= maxCol; col++) {
        const d = Math.hypot(col - px, row - py);
        if (d > safeRadius) continue;
        const falloff = 1 - d / safeRadius;
        const boost = falloff * falloff * strength;
        const idx = rowOffset + col;
        const next = grid.heat[idx] + boost;
        grid.heat[idx] = next > 1 ? 1 : next;
      }
    }
  }

  grid.pointerX = x;
  grid.pointerY = y;
}

/**
 * Crea un anillo radial expansivo (limitado a `MAX_ACTIVE_RINGS`).
 */
export function spawnRippleRing(
  grid: AsciiWakeGrid,
  x: number,
  y: number,
  maxRadius: number,
  speed: number,
  strength: number,
  bandWidth = 1.5,
  delay = 0,
): void {
  if (grid.rings.length >= MAX_ACTIVE_RINGS) {
    grid.rings.shift();
  }
  grid.rings.push({
    x,
    y,
    radius: 0,
    maxRadius: Math.max(1, maxRadius),
    speed: Math.max(0.1, speed),
    strength: clamp01(strength),
    bandWidth: Math.max(0.35, bandWidth),
    delay: Math.max(0, delay),
  });
}

/**
 * Calcula el radio necesario para que una onda nacida en `(x, y)` recorra toda la rejilla
 * hasta salir por la esquina mas lejana.
 */
export function computeFarthestCornerRadius(
  cols: number,
  rows: number,
  x: number,
  y: number,
  margin = 4,
): number {
  const farX = Math.max(x, cols - 1 - x);
  const farY = Math.max(y, rows - 1 - y);
  return Math.hypot(farX, farY) + margin;
}

/**
 * Evalua analiticamente la energia `[0, 1]` de los anillos activos en `(col, row)`
 * mediante crestas gaussianas limpias, dejando valles oscuros nitidos entre ondas.
 */
export function sampleRippleEnergy(
  rings: readonly RippleRing[],
  col: number,
  row: number,
): number {
  let energy = 0;

  for (const ring of rings) {
    if (ring.delay > 0) continue;
    const progress = clamp01(ring.radius / ring.maxRadius);
    const effectiveBand = Math.max(0.75, ring.bandWidth * (1 - 0.25 * progress));
    const delta = Math.abs(Math.hypot(col - ring.x, row - ring.y) - ring.radius);
    if (delta > effectiveBand * 2.15) continue;

    const normalized = delta / effectiveBand;
    const crest = Math.exp(-(normalized * normalized) * 2.2);
    const fade = Math.pow(1 - progress, 0.65);
    const wave = crest * fade * ring.strength;
    if (wave > energy) {
      energy = wave;
    }
  }

  return clamp01(energy);
}

/**
 * Genera una serie escalonada de ondas concentricas de agua que solo avanzan hacia fuera,
 * siendo cada anillo progresivamente mas fino y sutil que el anterior.
 */
export function spawnWaterRippleTrain(
  grid: AsciiWakeGrid,
  x: number,
  y: number,
  options: WaterRippleTrainOptions,
): void {
  const count = Math.max(1, Math.floor(options.count ?? 4));
  const baseBandWidth = Math.max(0.75, options.bandWidth ?? 1.9);
  const delayScale = Math.max(0.3, options.delayStepScale ?? 1);

  for (let i = 0; i < count; i++) {
    const baseDelay = i < RIPPLE_DELAYS.length ? RIPPLE_DELAYS[i] : 0.72 + (i - 3) * 0.28;
    const widthScale =
      i < RIPPLE_WIDTH_SCALES.length ? RIPPLE_WIDTH_SCALES[i] : Math.max(0.35, Math.pow(0.76, i));
    const strengthScale =
      i < RIPPLE_STRENGTH_SCALES.length
        ? RIPPLE_STRENGTH_SCALES[i]
        : Math.max(0.22, Math.pow(0.74, i));

    spawnRippleRing(
      grid,
      x,
      y,
      options.maxRadius,
      options.speed,
      options.strength * strengthScale,
      baseBandWidth * widthScale,
      baseDelay * delayScale,
    );
  }
}

/**
 * Avanza la simulacion termica de la estela y la propagacion de los anillos.
 * Los anillos se evaluan analiticamente via `sampleRippleEnergy` para no ensuciar `grid.heat`.
 */
export function stepAsciiWakeGrid(
  grid: AsciiWakeGrid,
  dtSeconds: number,
  decayRate: number,
): { isIdle: boolean; maxHeat: number } {
  const dt = Math.max(0, Math.min(0.1, dtSeconds));
  const decayFactor = Math.exp(-dt * Math.max(0.1, decayRate));

  const nextRings: RippleRing[] = [];
  for (const ring of grid.rings) {
    if (ring.delay > 0) {
      ring.delay = Math.max(0, ring.delay - dt);
      nextRings.push(ring);
      continue;
    }

    ring.radius += ring.speed * dt;
    if (ring.radius <= ring.maxRadius) {
      nextRings.push(ring);
    }
  }
  grid.rings = nextRings;

  let maxHeat = 0;
  for (let i = 0; i < grid.heat.length; i++) {
    let heat = grid.heat[i] * decayFactor;
    if (heat < IDLE_HEAT_EPSILON) {
      heat = 0;
    } else if (heat > 1) {
      heat = 1;
    }
    grid.heat[i] = heat;
    if (heat > maxHeat) {
      maxHeat = heat;
    }
  }

  const isIdle = maxHeat < IDLE_HEAT_EPSILON && grid.rings.length === 0 && grid.pointerX === null;
  return { isIdle, maxHeat };
}

/**
 * Elige un glifo ASCII segun la intensidad de calor de la estela u onda (estilo Bencho).
 */
export function pickAsciiWakeChar(heat: number): string {
  const clamped = clamp01(heat);
  const idx = Math.min(ASCII_WAKE_RAMP.length - 1, Math.floor(clamped * ASCII_WAKE_RAMP.length));
  return ASCII_WAKE_RAMP[idx];
}

/**
 * Calcula la altura normalizada `[0, 1]` de las ondas de agua suaves en toda la pantalla
 * y una atenuacion central sutil para preservar el contraste del contenido principal.
 */
export function sampleWaterSurfaceWave(
  nx: number,
  ny: number,
  timeSeconds: number,
): WaterWaveSample {
  const w1 = Math.sin(nx * 3.4 + ny * 1.9 - timeSeconds * 0.55);
  const w2 = Math.sin(nx * -2.2 + ny * 3.1 + timeSeconds * 0.42);
  const w3 = Math.cos(Math.hypot(nx * 1.1, ny + 0.1) * 5.2 - timeSeconds * 0.65);

  const height = clamp01(0.5 + 0.28 * w1 + 0.16 * w2 + 0.12 * w3);
  const distCenter = Math.hypot(nx * 0.85, (ny + 0.04) * 1.05);
  const centerAttenuation = 0.38 + 0.62 * smoothstep(0.18, 0.92, distCenter);

  return { height, centerAttenuation };
}
