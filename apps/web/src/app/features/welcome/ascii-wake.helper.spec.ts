import { describe, expect, it } from 'vitest';
import {
  classifyCadenzeLogoCell,
  computeFarthestCornerRadius,
  createAsciiWakeGrid,
  injectPointerWake,
  pickAsciiWakeChar,
  sampleCadenzeLogoCell,
  sampleRippleEnergy,
  sampleWaterSurfaceWave,
  smoothstep,
  spawnRippleRing,
  spawnWaterRippleTrain,
  stepAsciiWakeGrid,
} from './ascii-wake.helper';

describe('ascii-wake.helper', () => {
  it('classifies all 5 geometric zones of the CADENZE logo', () => {
    expect(classifyCadenzeLogoCell(0, 0)).toBe('inner-disc');
    expect(classifyCadenzeLogoCell(-0.39, 0)).toBe('c-glyph');
    expect(classifyCadenzeLogoCell(0.88, 0)).toBe('outer-ring');
    expect(classifyCadenzeLogoCell(-0.67, -0.57)).toBe('outer-disc');
    expect(classifyCadenzeLogoCell(0.95, 0.95)).toBe('outside');
  });

  it('strictly masks out everything outside the circular logo', () => {
    const outside = sampleCadenzeLogoCell(0.95, 0.95);
    expect(outside.zone).toBe('outside');
    expect(outside.dotScale).toBe(0);

    const edgeOutside = sampleCadenzeLogoCell(1.01, 0);
    expect(edgeOutside.zone).toBe('outside');
    expect(edgeOutside.dotScale).toBe(0);

    expect(sampleCadenzeLogoCell(0, 0).dotScale).toBeGreaterThan(0.5);
    expect(sampleCadenzeLogoCell(-0.39, 0).dotScale).toBeGreaterThan(0);
    expect(sampleCadenzeLogoCell(0.88, 0).dotScale).toBeGreaterThan(0.4);
    expect(sampleCadenzeLogoCell(-0.67, -0.57).dotScale).toBeGreaterThan(0.2);
  });

  it('injects pointer wake heat and cools down to idle', () => {
    const grid = createAsciiWakeGrid(12, 12);
    injectPointerWake(grid, 5, 5, 2, 5, 2.5, 0.8);

    expect(grid.heat[5 * 12 + 5]).toBeGreaterThan(0);
    expect(grid.heat[5 * 12 + 3]).toBeGreaterThan(0);

    grid.pointerX = null;
    grid.pointerY = null;

    let idle = false;
    for (let i = 0; i < 60; i++) {
      const result = stepAsciiWakeGrid(grid, 0.05, 3.2);
      if (result.isIdle) {
        idle = true;
        break;
      }
    }

    expect(idle).toBe(true);
  });

  it('expands and prunes analytical ripple rings with clean dark troughs', () => {
    const grid = createAsciiWakeGrid(30, 30);
    spawnRippleRing(grid, 15, 15, 12, 20, 0.9, 1.5, 0);
    expect(grid.rings.length).toBe(1);

    // After 0.25s, ring radius is 5 (clean peak at col=20, trough at center col=15)
    const mid = stepAsciiWakeGrid(grid, 0.1, 2.5);
    stepAsciiWakeGrid(grid, 0.1, 2.5);
    stepAsciiWakeGrid(grid, 0.05, 2.5);
    expect(mid.isIdle).toBe(false);
    expect(grid.heat[15 * 30 + 15]).toBe(0);
    expect(sampleRippleEnergy(grid.rings, 20, 15)).toBeGreaterThan(0.5);
    expect(sampleRippleEnergy(grid.rings, 15, 15)).toBeLessThan(0.05);

    // Advance past maxRadius
    for (let i = 0; i < 10; i++) {
      stepAsciiWakeGrid(grid, 0.1, 2.5);
    }
    expect(grid.rings.length).toBe(0);
  });

  it('computes farthest corner radius covering the entire grid plus margin', () => {
    const r = computeFarthestCornerRadius(100, 60, 10, 10, 6);
    const distToFarCorner = Math.hypot(89, 49);
    expect(r).toBeCloseTo(distToFarCorner + 6, 4);
  });

  it('spawns a staggered train of progressively thinner full-range outgoing water rings', () => {
    const grid = createAsciiWakeGrid(25, 25);
    spawnWaterRippleTrain(grid, 12, 12, {
      maxRadius: 20,
      speed: 20,
      strength: 0.95,
      bandWidth: 1.9,
      count: 4,
    });

    expect(grid.rings.length).toBe(4);
    for (let i = 1; i < grid.rings.length; i++) {
      expect(grid.rings[i].delay).toBeGreaterThan(grid.rings[i - 1].delay);
      expect(grid.rings[i].bandWidth).toBeLessThan(grid.rings[i - 1].bandWidth);
      expect(grid.rings[i].strength).toBeLessThan(grid.rings[i - 1].strength);
      expect(grid.rings[i].maxRadius).toBe(20);
    }

    let idle = false;
    for (let i = 0; i < 80; i++) {
      const result = stepAsciiWakeGrid(grid, 0.05, 3.8);
      if (result.isIdle) {
        idle = true;
        break;
      }
    }

    expect(grid.rings.length).toBe(0);
    expect(idle).toBe(true);
  });

  it('maps wake heat to Bencho ASCII glyphs', () => {
    expect(pickAsciiWakeChar(0)).toBe(':');
    expect(pickAsciiWakeChar(0.5)).toBe('*');
    expect(pickAsciiWakeChar(1)).toBe('@');
  });

  it('samples smooth bounded water waves with center attenuation', () => {
    expect(smoothstep(0, 1, -0.5)).toBe(0);
    expect(smoothstep(0, 1, 1.5)).toBe(1);

    const center = sampleWaterSurfaceWave(0, 0, 0);
    const edge = sampleWaterSurfaceWave(0.95, 0.85, 0);
    expect(center.height).toBeGreaterThanOrEqual(0);
    expect(center.height).toBeLessThanOrEqual(1);
    expect(edge.height).toBeGreaterThanOrEqual(0);
    expect(edge.height).toBeLessThanOrEqual(1);
    expect(center.centerAttenuation).toBeLessThan(edge.centerAttenuation);

    const later = sampleWaterSurfaceWave(0.4, 0.2, 2.5);
    const initial = sampleWaterSurfaceWave(0.4, 0.2, 0);
    expect(later.height).not.toBeCloseTo(initial.height, 3);
  });
});
