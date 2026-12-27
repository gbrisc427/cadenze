import { assertDateNotFuture, computeStateValueStats, roundToDecimalPlaces } from '@cadenze/shared';
import type {
  StateDefinition,
  StateMonthlyBucket,
  StateMonthlyStats,
} from '@cadenze/shared';

export { roundToDecimalPlaces };

export function emptyStateMonthlyStats(): StateMonthlyStats {
  return {
    recordedDays: 0,
    average: null,
    min: null,
    max: null,
  };
}

/**
 * Valida que el rango de escala del estado sea estrictamente creciente (`minScale < maxScale`).
 */
export function assertStateScaleValid(minScale: number, maxScale: number): void {
  if (!Number.isFinite(minScale) || !Number.isFinite(maxScale) || minScale >= maxScale) {
    throw new Error(`INVALID_STATE_SCALE: minScale (${minScale}) must be < maxScale (${maxScale})`);
  }
}

/**
 * Impide registrar valores de estado en fechas futuras respecto a `todayKey` (RNF / RF-EST).
 */
export function assertStateDateNotFuture(dateKey: string, todayKey: string): void {
  assertDateNotFuture(dateKey, todayKey, 'FUTURE_LOG_FORBIDDEN');
}

/**
 * Valida que el valor numérico respete los límites configurados de escala.
 * `null` (omisión voluntaria) siempre es válido.
 */
export function assertStateValueInScale(state: StateDefinition, value: number | null): void {
  if (value === null) {
    return;
  }

  if (!Number.isFinite(value) || value < state.minScale || value > state.maxScale) {
    throw new Error(
      `INVALID_STATE_VALUE: ${value} not in [${state.minScale}, ${state.maxScale}]`,
    );
  }
}

/** Alias por compatibilidad interna. */
export const assertStateValueInRange = assertStateValueInScale;

/**
 * Normaliza un valor real según `decimalPlaces`, preservando estrictamente `null` y `0`.
 */
export function normalizeStateValue(state: StateDefinition, value: number | null): number | null {
  if (value === null) {
    return null;
  }

  const rounded = roundToDecimalPlaces(value, state.decimalPlaces);
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Calcula estadísticas mensuales excluyendo estrictamente `null` e incluyendo `0`.
 */
export function computeMonthlyStateStats(
  entries: ReadonlyArray<{ value: number | null }>,
  decimalPlaces: number = 0,
): StateMonthlyStats {
  return computeStateValueStats(
    entries.map((entry) => entry.value),
    decimalPlaces,
  );
}

/**
 * Actualiza o inserta una entrada diaria dentro de un bucket mensual de estados
 * y recalcula sus estadísticas mensuales.
 */
export function upsertStateBucketEntry(
  bucket: StateMonthlyBucket,
  state: StateDefinition,
  day: number,
  rawValue: number | null,
): StateMonthlyBucket {
  assertStateValueInScale(state, rawValue);
  const value = normalizeStateValue(state, rawValue);

  const nextBucket: StateMonthlyBucket = {
    month: bucket.month,
    states: { ...bucket.states },
  };

  const existingEntries = nextBucket.states[state.id]?.entries ?? [];
  const filtered = existingEntries.filter((entry) => entry.day !== day);
  filtered.push({ day, value });
  filtered.sort((a, b) => a.day - b.day);

  nextBucket.states[state.id] = {
    entries: filtered,
    monthlyStats: computeMonthlyStateStats(filtered, state.decimalPlaces),
  };

  return nextBucket;
}
