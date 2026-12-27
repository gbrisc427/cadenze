import { Injectable, signal } from '@angular/core';
import { DEFAULT_SOUND_VOLUME } from '@cadenze/shared';
import { playBenchoSound, type BenchoSoundName } from '../sound/bencho-sounds';

export type SoundAction =
  | 'habit.complete'
  | 'habit.uncheck'
  | 'counter.increment'
  | 'counter.decrement'
  | 'state.record'
  | 'state.clear'
  | 'goal.milestoneCheck'
  | 'goal.milestoneUncheck'
  | 'goal.completed'
  | 'journal.addSection'
  | 'journal.unlockPast'
  | 'journal.export'
  | 'entity.create'
  | 'todo.complete'
  | 'entity.delete'
  | 'ui.select'
  | 'ui.navigate'
  | 'ui.panelOpen'
  | 'ui.modalOpen'
  | 'drag.start'
  | 'drag.drop'
  | 'action.error'
  | 'vault.boot';

export interface SoundActionSpec {
  sound: BenchoSoundName;
  volume: number;
  pitch?: number;
}

/**
 * Mapeo declarativo único de acciones de CADENZE a sonidos Bencho (MIT).
 */
export const SOUND_ACTION_MAP: Record<SoundAction, SoundActionSpec> = {
  'habit.complete': { sound: 'plop', volume: 0.55 },
  'habit.uncheck': { sound: 'sigh', volume: 0.35 },
  'counter.increment': { sound: 'dial', volume: 0.35, pitch: 1.06 },
  'counter.decrement': { sound: 'dial', volume: 0.35, pitch: 0.94 },
  'state.record': { sound: 'glint', volume: 0.45 },
  'state.clear': { sound: 'hush', volume: 0.3 },
  'goal.milestoneCheck': { sound: 'clack', volume: 0.45 },
  'goal.milestoneUncheck': { sound: 'sigh', volume: 0.3 },
  'goal.completed': { sound: 'paid', volume: 0.6 },
  'journal.addSection': { sound: 'crinkle', volume: 0.45 },
  'journal.unlockPast': { sound: 'latch', volume: 0.45 },
  'journal.export': { sound: 'landed', volume: 0.5 },
  'entity.create': { sound: 'perk', volume: 0.45 },
  'todo.complete': { sound: 'plop', volume: 0.5 },
  'entity.delete': { sound: 'toss', volume: 0.45 },
  'ui.select': { sound: 'tick', volume: 0.28 },
  'ui.navigate': { sound: 'step', volume: 0.25 },
  'ui.panelOpen': { sound: 'whisk', volume: 0.3 },
  'ui.modalOpen': { sound: 'glide', volume: 0.3 },
  'drag.start': { sound: 'wisp', volume: 0.25 },
  'drag.drop': { sound: 'landed', volume: 0.38 },
  'action.error': { sound: 'bump', volume: 0.45 },
  'vault.boot': { sound: 'boot', volume: 0.5 },
};

function clampVolume(raw: number): number {
  if (!Number.isFinite(raw)) {
    return DEFAULT_SOUND_VOLUME;
  }
  return Math.max(0, Math.min(100, Math.round(raw)));
}

@Injectable({ providedIn: 'root' })
export class SoundEffectsService {
  private readonly enabledSignal = signal(true);
  private readonly volumeSignal = signal(DEFAULT_SOUND_VOLUME);
  private player: typeof playBenchoSound = playBenchoSound;

  readonly enabled = this.enabledSignal.asReadonly();
  readonly volume = this.volumeSignal.asReadonly();

  configure(enabled: boolean, volume: number): void {
    this.enabledSignal.set(enabled);
    this.volumeSignal.set(clampVolume(volume));
  }

  setEnabled(enabled: boolean): void {
    this.enabledSignal.set(enabled);
  }

  setVolume(volume: number): void {
    this.volumeSignal.set(clampVolume(volume));
  }

  /**
   * Reproduce el sonido asociado a una acción de usuario si los sonidos están activos.
   */
  play(action: SoundAction): void {
    if (!this.enabledSignal() || this.volumeSignal() <= 0) {
      return;
    }
    const spec = SOUND_ACTION_MAP[action];
    const scaledVolume = spec.volume * (this.volumeSignal() / 100);
    this.player(spec.sound, { volume: scaledVolume, pitch: spec.pitch });
  }

  /**
   * Reproduce una muestra limpia al ajustar el volumen o reactivar el sonido.
   */
  preview(volumeOverride?: number): void {
    const vol = volumeOverride !== undefined ? clampVolume(volumeOverride) : this.volumeSignal();
    if (vol <= 0) {
      return;
    }
    const spec = SOUND_ACTION_MAP['state.record'];
    this.player(spec.sound, { volume: spec.volume * (vol / 100), pitch: spec.pitch });
  }

  /** Solo para tests unitarios. */
  overridePlayer(fn: typeof playBenchoSound): void {
    this.player = fn;
  }
}
