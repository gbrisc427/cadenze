import { Injectable, inject, signal } from '@angular/core';
import type { UserConfig, UserConfigUpdate } from '@cadenze/shared';
import { USER_CONFIG_GATEWAY } from '../gateways/user-config.gateway';
import { I18nService } from '../i18n/i18n.service';
import { ThemeAccentService } from './theme-accent.service';

@Injectable({ providedIn: 'root' })
export class UserConfigStoreService {
  private readonly gateway = inject(USER_CONFIG_GATEWAY);
  private readonly i18n = inject(I18nService);
  private readonly themeAccent = inject(ThemeAccentService);

  private readonly configSignal = signal<UserConfig | null>(null);
  private readonly savingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly config = this.configSignal.asReadonly();
  readonly saving = this.savingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();

  applyConfig(config: UserConfig): void {
    this.configSignal.set(config);
    this.i18n.setLanguage(config.language);
    this.themeAccent.setAccentColor(config.accentColor);
    if (typeof document !== 'undefined') {
      document.documentElement.style.setProperty(
        '--journal-font',
        config.journalFont === 'mono' ? 'var(--font-mono)' : 'var(--font-sans)',
      );
    }
  }

  async load(): Promise<UserConfig> {
    this.errorSignal.set(null);
    const loaded = await this.gateway.get();
    this.applyConfig(loaded);
    return loaded;
  }

  async update(patch: UserConfigUpdate): Promise<UserConfig> {
    this.savingSignal.set(true);
    this.errorSignal.set(null);
    try {
      const updated = await this.gateway.update(patch);
      this.applyConfig(updated);
      return updated;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown config error';
      this.errorSignal.set(message);
      throw err;
    } finally {
      this.savingSignal.set(false);
    }
  }
}
