/** Umbral canónico del nivel máximo (4) en mapas de calor de hábitos. */
export const HABIT_HEATMAP_LEVEL4_RATIO = 1.5;

export type HabitHeatmapLevel = 0 | 1 | 2 | 3 | 4;

/**
 * Convierte un ratio `valor / umbral` al nivel de intensidad discreto 0..4
 * compartido entre backend y frontend.
 */
export function computeHabitIntensityLevel(ratio: number): HabitHeatmapLevel {
  if (!Number.isFinite(ratio) || ratio <= 0) {
    return 0;
  }
  if (ratio < 0.5) {
    return 1;
  }
  if (ratio < 1) {
    return 2;
  }
  if (ratio < HABIT_HEATMAP_LEVEL4_RATIO) {
    return 3;
  }
  return 4;
}
