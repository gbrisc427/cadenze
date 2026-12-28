import { describe, expect, it } from 'vitest';
import type { StateDefinition } from '@cadenze/shared';
import {
  assertStateDateNotFuture,
  assertStateScaleValid,
  assertStateValueInScale,
  computeMonthlyStateStats,
  roundToDecimalPlaces,
  upsertStateBucketEntry,
} from '../domain/state/stateRules';

describe('stateRules (Nivel 1 — TF-I4-01, TF-I4-02)', () => {
  const energyState: StateDefinition = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Energía',
    minScale: 0,
    maxScale: 10,
    decimalPlaces: 0,
    unit: '/10',
    archived: false,
    createdAt: '2026-12-01T08:00:00.000Z',
  };

  it('TF-I4-01: validates scale bounds and rejects values outside [minScale, maxScale]', () => {
    expect(() => assertStateScaleValid(10, 5)).toThrowError(/INVALID_STATE_SCALE/);
    expect(() => assertStateScaleValid(5, 5)).toThrowError(/INVALID_STATE_SCALE/);
    expect(() => assertStateValueInScale(energyState, -1)).toThrowError(/INVALID_STATE_VALUE/);
    expect(() => assertStateValueInScale(energyState, 11)).toThrowError(/INVALID_STATE_VALUE/);
    expect(() => assertStateValueInScale(energyState, 0)).not.toThrow();
    expect(() => assertStateValueInScale(energyState, null)).not.toThrow();
  });

  it('TF-I4-02: distinguishes null (omitted) from 0 (real value) in averages', () => {
    expect(computeMonthlyStateStats([{ value: 4 }, { value: 0 }, { value: null }])).toEqual({
      recordedDays: 2,
      average: 2,
      min: 0,
      max: 4,
    });

    expect(computeMonthlyStateStats([{ value: null }])).toEqual({
      recordedDays: 0,
      average: null,
      min: null,
      max: null,
    });
  });

  it('rounds values according to decimalPlaces to avoid floating-point noise', () => {
    expect(roundToDecimalPlaces(7.40030420353982, 0)).toBe(7);
    expect(roundToDecimalPlaces(7.40030420353982, 1)).toBe(7.4);
    expect(roundToDecimalPlaces(7.4567, 2)).toBe(7.46);

    const bucket0 = upsertStateBucketEntry(
      { month: '2026-12', states: {} },
      energyState,
      21,
      7.40030420353982,
    );
    expect(bucket0.states[energyState.id]?.entries[0]?.value).toBe(7);

    const oneDecimalState: StateDefinition = { ...energyState, decimalPlaces: 1 };
    const bucket1 = upsertStateBucketEntry(
      { month: '2026-12', states: {} },
      oneDecimalState,
      21,
      7.40030420353982,
    );
    expect(bucket1.states[energyState.id]?.entries[0]?.value).toBe(7.4);
    expect(bucket1.states[energyState.id]?.monthlyStats.min).toBe(7.4);
    expect(bucket1.states[energyState.id]?.monthlyStats.max).toBe(7.4);
  });

  it('blocks future log dates', () => {
    expect(() => assertStateDateNotFuture('2026-12-22', '2026-12-21')).toThrowError(
      /FUTURE_LOG_FORBIDDEN/,
    );
  });
});
