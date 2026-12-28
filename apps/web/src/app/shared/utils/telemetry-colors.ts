/**
 * Mapea un porcentaje de cumplimiento (0..100) al nivel discreto 0..4.
 */
export function computeCoverageLevel(percent: number): 0 | 1 | 2 | 3 | 4 {
  if (percent <= 0) return 0;
  if (percent <= 25) return 1;
  if (percent <= 50) return 2;
  if (percent <= 75) return 3;
  return 4;
}

/**
 * Mapea un porcentaje de cumplimiento (0..100) a una rampa exacta de 5 pasos
 * coherente con el mapa de calor colectivo.
 */
export function complianceTextColor(percent: number): string {
  const level = computeCoverageLevel(percent);
  switch (level) {
    case 0:
      return 'rgba(238, 227, 225, 0.34)';
    case 1:
      return 'color-mix(in srgb, var(--accent-color) 42%, rgba(238, 227, 225, 0.32))';
    case 2:
      return 'color-mix(in srgb, var(--accent-color) 62%, rgba(238, 227, 225, 0.25))';
    case 3:
      return 'color-mix(in srgb, var(--accent-color) 82%, rgba(238, 227, 225, 0.12))';
    default:
      return 'var(--accent-color)';
  }
}
