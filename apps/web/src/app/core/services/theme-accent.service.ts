import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import {
  BRAND_COLORS,
  DEFAULT_GLASS_INTENSITY,
  type JournalFont,
  type SurfaceStyle,
} from '@cadenze/shared';
import { UiPreferencesStorageService } from './ui-preferences-storage.service';

const SURFACE_STORAGE_KEY = 'cadenze:surface-style';
const INTENSITY_STORAGE_KEY = 'cadenze:glass-intensity';

function clampGlassIntensity(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_GLASS_INTENSITY;
  }
  return Math.max(0, Math.min(100, Math.round(value)));
}

@Injectable({ providedIn: 'root' })
export class ThemeAccentService {
  private readonly document = inject(DOCUMENT);
  private readonly storage = inject(UiPreferencesStorageService);

  private readonly currentAccent = signal<string>(BRAND_COLORS.accentDefault);
  private readonly currentIntensity = signal<number>(this.loadInitialGlassIntensity());
  private readonly currentSurface = signal<SurfaceStyle>(
    this.currentIntensity() === 0 ? 'solid' : 'glass',
  );

  readonly accentColor = this.currentAccent.asReadonly();
  readonly glassIntensity = this.currentIntensity.asReadonly();
  readonly surfaceStyle = this.currentSurface.asReadonly();

  constructor() {
    this.applyGlassDom(this.currentIntensity());
  }

  private loadInitialGlassIntensity(): number {
    const stored = this.storage.getNumber(INTENSITY_STORAGE_KEY);
    if (stored !== null) {
      return clampGlassIntensity(stored);
    }
    return this.storage.getItem(SURFACE_STORAGE_KEY) === 'solid' ? 0 : DEFAULT_GLASS_INTENSITY;
  }

  setAccentColor(hexColor: string): void {
    this.currentAccent.set(hexColor);
    this.document.documentElement.style.setProperty('--accent-color', hexColor);
  }

  setJournalFont(font: JournalFont): void {
    this.document.documentElement.style.setProperty(
      '--journal-font',
      font === 'mono' ? 'var(--font-mono)' : 'var(--font-sans)',
    );
  }

  setGlassIntensity(rawValue: number): void {
    const clamped = clampGlassIntensity(rawValue);
    const style: SurfaceStyle = clamped === 0 ? 'solid' : 'glass';
    this.currentIntensity.set(clamped);
    this.currentSurface.set(style);
    this.applyGlassDom(clamped);
    this.storage.setItem(INTENSITY_STORAGE_KEY, String(clamped));
    this.storage.setItem(SURFACE_STORAGE_KEY, style);
  }

  setSurfaceStyle(style: SurfaceStyle): void {
    if (style === 'solid') {
      this.setGlassIntensity(0);
      return;
    }
    if (this.currentIntensity() === 0) {
      this.setGlassIntensity(DEFAULT_GLASS_INTENSITY);
      return;
    }
    this.applyGlassDom(this.currentIntensity());
  }

  setPlatform(platform: string): void {
    this.document.documentElement.dataset['platform'] = platform;
    this.document.documentElement.classList.toggle('is-desktop', platform !== 'browser');
  }

  private applyGlassDom(intensity: number): void {
    const style: SurfaceStyle = intensity === 0 ? 'solid' : 'glass';
    this.document.documentElement.dataset['surface'] = style;
    this.document.documentElement.style.setProperty('--glass-level', (intensity / 100).toFixed(2));
  }
}
