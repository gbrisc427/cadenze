export interface HsvColor {
  /** Tono en grados `[0, 360]`. */
  h: number;
  /** Saturacion normalizada `[0, 1]`. */
  s: number;
  /** Valor / brillo normalizado `[0, 1]`. */
  v: number;
}

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const FALLBACK_HEX = '#78A6C2';

function clamp(value: number, min: number, max: number): number {
  if (value <= min) return min;
  if (value >= max) return max;
  return value;
}

function toHexByte(channel: number): string {
  return Math.round(clamp(channel, 0, 255))
    .toString(16)
    .padStart(2, '0')
    .toUpperCase();
}

/**
 * Normaliza un texto HEX a `#RRGGBB` en mayusculas o devuelve `null` si no es valido.
 */
export function normalizeHexColor(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return HEX_COLOR_RE.test(candidate) ? candidate.toUpperCase() : null;
}

/**
 * Convierte un color `#RRGGBB` a espacio HSV (`h: 0..360`, `s: 0..1`, `v: 0..1`).
 */
export function hexToHsv(hex: string): HsvColor {
  const normalized = normalizeHexColor(hex) ?? FALLBACK_HEX;
  const r = parseInt(normalized.slice(1, 3), 16) / 255;
  const g = parseInt(normalized.slice(3, 5), 16) / 255;
  const b = parseInt(normalized.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let h = 0;
  if (delta > 0) {
    if (max === r) {
      h = 60 * (((g - b) / delta) % 6);
    } else if (max === g) {
      h = 60 * ((b - r) / delta + 2);
    } else {
      h = 60 * ((r - g) / delta + 4);
    }
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : delta / max;
  return { h, s, v: max };
}

/**
 * Convierte coordenadas HSV (`h: 0..360`, `s: 0..1`, `v: 0..1`) a `#RRGGBB` en mayusculas.
 */
export function hsvToHex(h: number, s: number, v: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = clamp(s, 0, 1);
  const val = clamp(v, 0, 1);

  const c = val * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = val - c;

  let rPrime = 0;
  let gPrime = 0;
  let bPrime = 0;

  if (hue < 60) {
    rPrime = c;
    gPrime = x;
  } else if (hue < 120) {
    rPrime = x;
    gPrime = c;
  } else if (hue < 180) {
    gPrime = c;
    bPrime = x;
  } else if (hue < 240) {
    gPrime = x;
    bPrime = c;
  } else if (hue < 300) {
    rPrime = x;
    bPrime = c;
  } else {
    rPrime = c;
    bPrime = x;
  }

  return `#${toHexByte((rPrime + m) * 255)}${toHexByte((gPrime + m) * 255)}${toHexByte((bPrime + m) * 255)}`;
}
