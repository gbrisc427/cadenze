import type {
  StateDefinition,
  StateMonthlyBucket,
  StateMonthlyStats,
} from '@cadenze/shared';

export function emptyStateMonthlyStats(): StateMonthlyStats {
  return {
    recordedDays: 0,
    average: null,
    min: null,
    max: null,
  };
}

/**
 * Redondea un numero a la cantidad indicada de decimales (0..4) evitando ruido IEEE 754.
 */
export function roundToDecimalPlaces(value: number, decimalPlaces: number): number {
  const places = Math.max(0, Math.min(4, Math.trunc(decimalPlaces)));
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

export function assertStateScaleValid(minScale: number, maxScale: number): void {
  if (!Number.isFinite(minScale) || !Number.isFinite(maxScale) || minScale >= maxScale) {
    throw new Error(`INVALID_STATE_SCALE: [${minScale}, ${maxScale}]`);
  }
}

export function assertStateDateNotFuture(date: string, today: string): void {
  if (date > today) {
    throw new Error(`FUTURE_LOG_FORBIDDEN: ${date}`);
  }
}

/**
 * Validacion estricta de valor:
 * - `null`: siempre valido (omision voluntaria del registro).
 * - numero (`0` incluido): debe ser finito y caer dentro de `[minScale, maxScale]`.
 */
export function assertStateValueInScale(
  state: StateDefinition,
  value: number | null,
): void {
  if (value === null) {
    return;
  }

  if (!Number.isFinite(value) || value < state.minScale || value > state.maxScale) {
    throw new Error(
      `INVALID_STATE_VALUE: ${value} outside [${state.minScale}, ${state.maxScale}]`,
    );
  }
}

/**
 * Calcula estadisticas omitiendo estrictamente `null` y conservando `0` como valor real.
 * Ejemplo: `[4, 0, null]` => `{ recordedDays: 2, average: 2, min: 0, max: 4 }`.
 */
export function computeMonthlyStateStats(
  entries: ReadonlyArray<{ value: number | null }>,
  decimalPlaces = 0,
): StateMonthlyStats {
  const realValues: number[] = [];
  for (const entry of entries) {
    if (entry.value !== null) {
      realValues.push(entry.value);
    }
  }

  if (realValues.length === 0) {
    return emptyStateMonthlyStats();
  }

  const avgDecimals = Math.max(1, Math.min(4, decimalPlaces));
  const sum = realValues.reduce((acc, current) => acc + current, 0);
  return {
    recordedDays: realValues.length,
    average: roundToDecimalPlaces(sum / realValues.length, avgDecimals),
    min: roundToDecimalPlaces(Math.min(...realValues), decimalPlaces),
    max: roundToDecimalPlaces(Math.max(...realValues), decimalPlaces),
  };
}

export function upsertStateBucketEntry(
  bucket: StateMonthlyBucket,
  state: StateDefinition,
  day: number,
  value: number | null,
): StateMonthlyBucket {
  assertStateValueInScale(state, value);

  const places = state.decimalPlaces ?? 0;
  const normalizedValue = value === null ? null : roundToDecimalPlaces(value, places);

  const existingRecord = bucket.states[state.id];
  const filtered = (existingRecord?.entries ?? []).filter((entry) => entry.day !== day);
  const nextEntries = [...filtered, { day, value: normalizedValue }].sort((a, b) => a.day - b.day);
  const nextStats = computeMonthlyStateStats(nextEntries, places);

  return {
    month: bucket.month,
    states: {
      ...bucket.states,
      [state.id]: {
        entries: nextEntries,
        monthlyStats: nextStats,
      },
    },
  };
}
