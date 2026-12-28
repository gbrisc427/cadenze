/* ── Bencho sounds (MIT subset for CADENZE) ───────────────────────────────
   Synthesised locally with the Web Audio API: zero audio files, zero
   dependencies, 100% offline-first.
   Source: https://bencho.dev/sounds (https://github.com/cabralorenzo/bencho)

   MIT License — Copyright (c) 2026 Lorenzo Cabra
   Plop is rebuilt from cuelume by Daniel Belyi (MIT, © 2026 Daniel Belyi). */

export interface BenchoNote {
  hz: number;
  to?: number;
  glide?: number;
  ms: number;
  gain?: number;
  wave?: OscillatorType;
  cut?: number;
  at?: number;
  atk?: number;
  noise?: 'bandpass' | 'lowpass';
  q?: number;
  lin?: true;
}

export const BENCHO_SOUNDS = {
  /* Glint · Selection */
  glint: [
    { hz: 2270, to: 2080, ms: 30, gain: 0.04, atk: 1, glide: 10 },
    { hz: 3370, to: 3100, ms: 26, gain: 0.032, atk: 1 },
    { hz: 4200, ms: 18, gain: 0.04, noise: 'bandpass', q: 1.2, atk: 1 },
    { hz: 520, to: 420, ms: 30, gain: 0.0096, atk: 1 },
  ],
  /* Clack · Selection */
  clack: [
    { hz: 2600, ms: 5, gain: 0.19, noise: 'bandpass', q: 0.5, atk: 0.5 },
    { hz: 75, to: 48, ms: 48, gain: 0.071, at: 2, atk: 2, glide: 12 },
    { hz: 55, ms: 48, gain: 0.026, at: 3, atk: 3 },
    { hz: 2800, ms: 5, gain: 0.19, noise: 'bandpass', q: 0.5, at: 106, atk: 0.5 },
    { hz: 75, to: 48, ms: 48, gain: 0.077, at: 108, atk: 2, glide: 12 },
    { hz: 55, ms: 48, gain: 0.03, at: 110, atk: 3 },
  ],
  /* Dial · Progress (pressCount on bencho.dev/sounds) */
  dial: [
    { hz: 900, to: 1800, glide: 600, ms: 718, gain: 0.076, noise: 'bandpass', q: 2, atk: 150, lin: true },
    { hz: 200, to: 500, glide: 600, ms: 744, gain: 0.057, noise: 'lowpass', q: 0.7, atk: 150, lin: true },
    { hz: 2600, to: 3600, glide: 600, ms: 737, gain: 0.019, noise: 'bandpass', q: 4, atk: 150, lin: true },
  ],
  /* Crinkle · Actions */
  crinkle: [
    { hz: 3400, ms: 22, gain: 0.05, at: 0, q: 2, noise: 'bandpass', atk: 1 },
    { hz: 2600, ms: 18, gain: 0.04, at: 34, q: 2, noise: 'bandpass', atk: 1 },
    { hz: 4200, ms: 16, gain: 0.035, at: 61, q: 2, noise: 'bandpass', atk: 1 },
    { hz: 3000, ms: 24, gain: 0.045, at: 92, q: 2, noise: 'bandpass', atk: 1 },
  ],
  /* Toss · Movement */
  toss: [
    { hz: 1100, to: 520, ms: 170, gain: 0.03, q: 0.8, noise: 'bandpass', atk: 40, lin: true },
  ],
  /* Paid · Feedback */
  paid: [
    { hz: 587, ms: 170, gain: 0.05, wave: 'sine', cut: 2600, atk: 5 },
    { hz: 880, ms: 460, gain: 0.046, wave: 'sine', cut: 2800, atk: 6, at: 95 },
    { hz: 1760, ms: 300, gain: 0.009, wave: 'sine', atk: 8, at: 100 },
  ],
  /* Landed · Feedback */
  landed: [
    { hz: 330, to: 620, ms: 120, gain: 0.018, wave: 'triangle', cut: 1400, atk: 30 },
    { hz: 784, ms: 120, gain: 0.04, wave: 'sine', cut: 2600, atk: 4, at: 70 },
    { hz: 1047, ms: 130, gain: 0.04, wave: 'sine', cut: 2800, atk: 4, at: 140 },
    { hz: 1319, ms: 520, gain: 0.044, wave: 'sine', cut: 3000, atk: 5, at: 210 },
    { hz: 2638, ms: 320, gain: 0.007, wave: 'sine', atk: 8, at: 215 },
  ],
  /* Plop · Actions (bubbleTap on bencho.dev/sounds) */
  plop: [
    { hz: 480, to: 300, glide: 18, ms: 23, gain: 0.064, atk: 1 },
    { hz: 600, to: 900, glide: 40, ms: 61, gain: 0.015, atk: 12 },
    { hz: 960, to: 600, glide: 18, ms: 18, gain: 0.016, atk: 1 },
  ],
  /* Hush · System (off on bencho.dev/sounds) */
  hush: [
    { hz: 330, to: 247, ms: 88, gain: 0.03, wave: 'sine', cut: 720, atk: 8 },
  ],
  /* Wisp · Movement (lift on bencho.dev/sounds) */
  wisp: [
    { hz: 660, to: 720, ms: 38, gain: 0.028, wave: 'sine' },
  ],
  /* Sigh · Feedback */
  sigh: [
    { hz: 262, to: 131, ms: 28, gain: 0.065, wave: 'triangle', cut: 1700, atk: 8 },
  ],
  /* Perk · Notifications */
  perk: [
    { hz: 330, ms: 360, gain: 0.053, wave: 'sine', cut: 560, atk: 90 },
  ],
  /* Whisk · Navigation */
  whisk: [
    { hz: 124, to: 65, ms: 130, gain: 0.067, wave: 'sine', cut: 560, atk: 50 },
  ],
  /* Bump · Feedback (deny on bencho.dev/sounds) */
  bump: [
    { hz: 208, to: 165, ms: 120, gain: 0.03, wave: 'sine', cut: 520, atk: 10 },
  ],
  /* Glide · Navigation */
  glide: [
    { hz: 397, to: 276, ms: 205, gain: 0.065, wave: 'sine', cut: 820, atk: 90 },
  ],
  /* Step · Navigation */
  step: [
    { hz: 227, to: 114, ms: 311, gain: 0.051, wave: 'sine', cut: 820, atk: 90 },
  ],
  /* Tick · Selection (click on bencho.dev/sounds) */
  tick: [
    { hz: 196, to: 130, ms: 150, gain: 0.07, wave: 'sine', cut: 900 },
  ],
  /* Latch · Selection */
  latch: [
    { hz: 256, ms: 90, gain: 0.058, wave: 'square', cut: 2400, atk: 10 },
  ],
  /* Boot · System */
  boot: [
    { hz: 291, ms: 360, gain: 0.043, wave: 'sine', cut: 560, atk: 90 },
  ],
} satisfies Record<string, ReadonlyArray<BenchoNote>>;

export type BenchoSoundName = keyof typeof BENCHO_SOUNDS;

let sharedCtx: AudioContext | null = null;
const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();

function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noiseCache.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseCache.set(ctx, buffer);
  }
  return buffer;
}

export function scheduleBenchoNotes(
  ctx: BaseAudioContext,
  notes: ReadonlyArray<BenchoNote>,
  when: number,
  volume = 1,
  bend = 1,
): void {
  if (volume <= 0) {
    return;
  }

  for (const note of notes) {
    const t0 = when + (note.at ?? 0) / 1000;
    const t1 = t0 + note.ms / 1000;
    const tg = note.glide ? t0 + note.glide / 1000 : t1;
    let source: AudioScheduledSourceNode;
    let head: AudioNode;

    if (note.noise) {
      const bufferSource = ctx.createBufferSource();
      bufferSource.buffer = getNoiseBuffer(ctx);
      bufferSource.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = note.noise;
      filter.frequency.setValueAtTime(note.hz * bend, t0);
      if (note.to) {
        filter.frequency.exponentialRampToValueAtTime(note.to * bend, tg);
      }
      if (note.q !== undefined) {
        filter.Q.value = note.q;
      }
      bufferSource.connect(filter);
      source = bufferSource;
      head = filter;
    } else {
      const osc = ctx.createOscillator();
      osc.type = note.wave ?? 'sine';
      osc.frequency.setValueAtTime(note.hz * bend, t0);
      if (note.to) {
        osc.frequency.exponentialRampToValueAtTime(note.to * bend, tg);
      }
      source = osc;
      head = osc;
    }

    const gainNode = ctx.createGain();
    const atk = Math.min((note.atk ?? 4) / 1000, (note.ms / 1000) * 0.6);
    const peak = Math.max(0.0001, (note.gain ?? 0.05) * volume);
    gainNode.gain.setValueAtTime(0.0001, t0);
    if (note.lin) {
      gainNode.gain.linearRampToValueAtTime(peak, t0 + atk);
    } else {
      gainNode.gain.exponentialRampToValueAtTime(peak, t0 + atk);
    }
    gainNode.gain.exponentialRampToValueAtTime(0.0001, t1);

    let tail: AudioNode = head;
    if (note.cut) {
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = note.cut;
      head.connect(lowpass);
      tail = lowpass;
    }

    tail.connect(gainNode).connect(ctx.destination);
    if (note.noise) {
      (source as AudioBufferSourceNode).start(t0, Math.random() * 1.5);
    } else {
      source.start(t0);
    }
    source.stop(t1 + 0.02);
  }
}

export function playBenchoSound(
  name: BenchoSoundName,
  options: { volume?: number; pitch?: number } = {},
): void {
  const volume = options.volume ?? 1;
  if (volume <= 0 || typeof window === 'undefined' || typeof AudioContext === 'undefined') {
    return;
  }

  try {
    sharedCtx ??= new AudioContext();
    if (sharedCtx.state === 'suspended') {
      void sharedCtx.resume().catch(() => undefined);
    }
    scheduleBenchoNotes(
      sharedCtx,
      BENCHO_SOUNDS[name],
      sharedCtx.currentTime + 0.005,
      volume,
      options.pitch ?? 1,
    );
  } catch {
    // Graceful no-op when audio output is unavailable or blocked.
  }
}
