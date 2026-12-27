import { Injectable } from '@angular/core';

/**
 * Envuelve el acceso seguro a `localStorage` para preferencias visuales locales
 * (anchos de panel, intensidad glass) evitando accesos directos al global.
 */
@Injectable({ providedIn: 'root' })
export class UiPreferencesStorageService {
  getItem(key: string): string | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  setItem(key: string, value: string): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    try {
      localStorage.setItem(key, value);
    } catch {
      // Ignore quota / privacy mode storage errors
    }
  }

  getNumber(key: string): number | null {
    const raw = this.getItem(key);
    if (raw === null || raw === '') {
      return null;
    }
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
}
