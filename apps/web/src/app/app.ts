import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import type { Language } from '@cadenze/shared';
import { I18nService } from './core/i18n/i18n.service';
import { UserConfigStoreService } from './core/services/user-config-store.service';
import { VaultStoreService } from './core/services/vault-store.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly i18n = inject(I18nService);
  readonly vaultStore = inject(VaultStoreService);
  readonly userConfigStore = inject(UserConfigStoreService);

  async switchLanguage(language: Language): Promise<void> {
    this.i18n.setLanguage(language);
    if (this.vaultStore.hasVault()) {
      await this.userConfigStore.update({ language });
    }
  }
}
