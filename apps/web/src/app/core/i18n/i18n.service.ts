import { Injectable, computed, signal } from '@angular/core';
import type { Language } from '@cadenze/shared';
import { TRANSLATIONS } from './translations';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly currentLanguage = signal<Language>('es');

  readonly language = this.currentLanguage.asReadonly();
  readonly t = computed(() => TRANSLATIONS[this.currentLanguage()]);

  setLanguage(lang: Language): void {
    this.currentLanguage.set(lang);
  }
}
