import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BENCHO_SOUNDS } from '../sound/bencho-sounds';
import { SOUND_ACTION_MAP, SoundEffectsService } from './sound-effects.service';

describe('SoundEffectsService', () => {
  it('maps every SoundAction to a valid MIT Bencho sound definition', () => {
    for (const spec of Object.values(SOUND_ACTION_MAP)) {
      expect(spec.sound in BENCHO_SOUNDS).toBe(true);
      expect(spec.volume).toBeGreaterThan(0);
      expect(spec.volume).toBeLessThanOrEqual(1);
    }
  });

  it('respects enabled flag and scales volume accurately', () => {
    const service = TestBed.inject(SoundEffectsService);
    const spy = vi.fn();
    service.overridePlayer(spy);

    service.configure(false, 80);
    service.play('habit.complete');
    expect(spy).not.toHaveBeenCalled();

    service.configure(true, 0);
    service.play('habit.complete');
    expect(spy).not.toHaveBeenCalled();

    service.configure(true, 50);
    service.play('goal.completed');
    expect(spy).toHaveBeenCalledWith('paid', { volume: 0.3, pitch: undefined });

    service.preview(100);
    expect(spy).toHaveBeenCalledWith('glint', { volume: 0.45, pitch: undefined });
  });

  it('degrades silently when AudioContext is unavailable', () => {
    const service = TestBed.inject(SoundEffectsService);
    service.configure(true, 70);
    expect(() => service.play('ui.select')).not.toThrow();
  });
});
