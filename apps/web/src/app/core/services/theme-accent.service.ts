import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';
import { BRAND_COLORS } from '@cadenze/shared';

@Injectable({ providedIn: 'root' })
export class ThemeAccentService {
  private readonly document = inject(DOCUMENT);
  private readonly currentAccent = signal<string>(BRAND_COLORS.accentDefault);

  readonly accentColor = this.currentAccent.asReadonly();

  setAccentColor(hexColor: string): void {
    this.currentAccent.set(hexColor);
    this.document.documentElement.style.setProperty('--accent-color', hexColor);
  }
}
