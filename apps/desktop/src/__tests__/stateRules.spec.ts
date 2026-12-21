import { describe, expect, it } from 'vitest';
import type { StateDefinition } from '@cadenze/shared';
import {
  assertStateDateNotFuture,
  assertStateScaleValid,
  assertStateValueInScale,
  computeMonthlyStateStats,
} from '../domain/state/stateRules';

describe('stateRules (Nivel 1 — TF-I4-01, TF-I4-02)', () => {
  const energyState: StateDefinition = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Energía',
    minScale: 0,
    maxScale: 10,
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

  it('blocks future log dates', () => {
    expect(() => assertStateDateNotFuture('2026-12-22', '2026-12-21')).toThrowError(
      /FUTURE_LOG_FORBIDDEN/,
    );
  });
});
