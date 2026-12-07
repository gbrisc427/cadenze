import { Component, inject } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  template: `
    <section class="space-y-3">
      <h2 class="text-2xl font-semibold text-[var(--text-primary)]">
        {{ i18n.t().placeholders.dashboardTitle }}
      </h2>
      <p class="text-sm text-[var(--text-muted)]">
        {{ i18n.t().placeholders.dashboardDesc }}
      </p>
    </section>
  `,
})
export class DashboardComponent {
  readonly i18n = inject(I18nService);
}
