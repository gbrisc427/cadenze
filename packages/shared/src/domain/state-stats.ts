export interface StateValueStats {
  recordedDays: number;
  average: number | null;
  min: number | null;
  max: number | null;
}

/** Redondea un número a la precisión decimal indicada. */
export function roundToDecimalPlaces(value: number, decimalPlaces: number): number {
  const factor = 10 ** decimalPlaces;
  return Math.round(value * factor) / factor;
}

/**
 * Calcula estadísticas de una serie de valores de Estado respetando
 * la semántica estricta `null` (omisión voluntaria) frente a `0` (valor real).
 */
export function computeStateValueStats(
  values: ReadonlyArray<number | null>,
  decimalPlaces: number,
): StateValueStats {
  const nonNull = values.filter((value): value is number => value !== null);
  if (nonNull.length === 0) {
    return {
      recordedDays: 0,
      average: null,
      min: null,
      max: null,
    };
  }

  let sum = 0;
  let min = nonNull[0]!;
  let max = nonNull[0]!;
  for (const value of nonNull) {
    sum += value;
    if (value < min) min = value;
    if (value > max) max = value;
  }

  return {
    recordedDays: nonNull.length,
    average: roundToDecimalPlaces(sum / nonNull.length, decimalPlaces + 1),
    min: roundToDecimalPlaces(min, decimalPlaces),
    max: roundToDecimalPlaces(max, decimalPlaces),
  };
}
