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

  const sum = realValues.reduce((acc, current) => acc + current, 0);
  return {
    recordedDays: realValues.length,
    average: Math.round((sum / realValues.length) * 100) / 100,
    min: Math.min(...realValues),
    max: Math.max(...realValues),
  };
}

export function upsertStateBucketEntry(
  bucket: StateMonthlyBucket,
  state: StateDefinition,
  day: number,
  value: number | null,
): StateMonthlyBucket {
  assertStateValueInScale(state, value);

  const existingRecord = bucket.states[state.id];
  const filtered = (existingRecord?.entries ?? []).filter((entry) => entry.day !== day);
  const nextEntries = [...filtered, { day, value }].sort((a, b) => a.day - b.day);
  const nextStats = computeMonthlyStateStats(nextEntries);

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
