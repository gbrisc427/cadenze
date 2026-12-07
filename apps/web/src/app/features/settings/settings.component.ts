import { Component, inject } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  template: `
    <section class="space-y-3">
      <h2 class="text-2xl font-semibold text-[var(--text-primary)]">
        {{ i18n.t().placeholders.settingsTitle }}
      </h2>
      <p class="text-sm text-[var(--text-muted)]">
        {{ i18n.t().placeholders.settingsDesc }}
      </p>
    </section>
  `,
})
export class SettingsComponent {
  readonly i18n = inject(I18nService);
}
