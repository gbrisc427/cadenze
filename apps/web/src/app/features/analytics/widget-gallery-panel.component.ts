import { Component, computed, inject, input, output, signal } from '@angular/core';
import type { AnalyticsWidgetChartType } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { getWidgetSpec } from './analytics-widget-specs';

type GalleryFilter = 'all' | 'interactive' | 'readonly';

interface GalleryEntry {
  chartType: AnalyticsWidgetChartType;
  label: string;
  sizeLabel: string;
  interactive: boolean;
}

const ORDERED_TYPES: ReadonlyArray<AnalyticsWidgetChartType> = [
  'todo',
  'rings',
  'kpi',
  'bar',
  'heatmap',
  'area',
  'stacked-bar',
  'goal-card',
  'group-summary',
  'group-actions',
];

/**
 * Galeria lateral derecha desplegable para arrastrar los 10 widgets
 * directamente al Bento Grid de /analytics (o añadirlos rapido con `+`).
 */
@Component({
  selector: 'app-widget-gallery-panel',
  standalone: true,
  imports: [LineIconComponent, SegmentedTabsComponent],
  host: { class: 'flex h-full shrink-0' },
  template: `
    @if (open()) {
      <aside
        data-testid="widget-gallery-panel"
        class="relative flex h-full w-72 shrink-0 flex-col border-l border-[var(--border-divider)] bg-[var(--bg-sidebar)]"
      >
        <div class="flex h-10 shrink-0 items-center justify-between px-3.5">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ i18n.t().analytics.galleryTitle }}
          </span>
          <button
            type="button"
            data-testid="widget-gallery-close"
            (click)="close.emit()"
            [title]="i18n.t().analytics.toggleGallery"
            class="cursor-pointer rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-3.5 w-3.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
            </svg>
          </button>
        </div>

        <p class="shrink-0 px-3.5 pb-2 text-[11px] text-[var(--text-muted)]">
          {{ i18n.t().analytics.galleryHint }}
        </p>

        <div class="shrink-0 px-3 pb-2.5">
          <app-segmented-tabs
            size="sm"
            [tabs]="filterTabs()"
            [activeId]="filter()"
            (selectTab)="onFilterChange($event)"
          />
        </div>

        <div class="min-h-0 flex-1 space-y-2.5 overflow-y-auto px-3 pb-5">
          @for (entry of filteredEntries(); track entry.chartType) {
            <div
              [attr.data-testid]="'gallery-item-' + entry.chartType"
              (pointerdown)="onCardPointerDown($event, entry.chartType)"
              class="group cursor-grab select-none rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 transition-colors hover:border-[var(--accent-color)] active:cursor-grabbing"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <p class="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {{ entry.label }}
                  </p>
                  <div class="mt-0.5 flex items-center gap-1.5 font-mono text-[9px] uppercase text-[var(--text-muted)]">
                    <span>{{ entry.sizeLabel }}</span>
                    <span>·</span>
                    <span [class.text-[var(--accent-color)]]="entry.interactive">
                      {{ entry.interactive ? i18n.t().analytics.groupTypeInteractive : i18n.t().analytics.groupTypeReadOnly }}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  [attr.data-testid]="'gallery-add-' + entry.chartType"
                  (click)="quickAdd.emit(entry.chartType)"
                  [title]="entry.label"
                  class="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-muted)] transition-colors hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
                >
                  <app-line-icon name="plus" [size]="12" [strokeWidth]="2.6" />
                </button>
              </div>

              <!-- Miniatura visual representativa -->
              <div class="mt-2 flex h-12 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-divider)] bg-[var(--bg-primary)] px-2.5">
                @switch (entry.chartType) {
                  @case ('todo') {
                    <div class="w-full space-y-1">
                      <div class="flex items-center gap-1.5">
                        <span class="h-2.5 w-2.5 rounded-sm border border-[var(--accent-color)] bg-[var(--accent-color)]/30"></span>
                        <span class="h-1.5 w-3/4 rounded-full bg-[var(--text-muted)]/35"></span>
                      </div>
                      <div class="flex items-center gap-1.5">
                        <span class="h-2.5 w-2.5 rounded-sm border border-[var(--border-strong)]"></span>
                        <span class="h-1.5 w-1/2 rounded-full bg-[var(--text-muted)]/25"></span>
                      </div>
                    </div>
                  }
                  @case ('rings') {
                    <svg viewBox="0 0 40 40" class="h-9 w-9 -rotate-90">
                      <circle cx="20" cy="20" r="15" fill="none" stroke="rgba(238,227,225,0.12)" stroke-width="3" />
                      <circle cx="20" cy="20" r="15" fill="none" stroke="var(--brand-series-1)" stroke-width="3" stroke-dasharray="70 95" stroke-linecap="round" />
                      <circle cx="20" cy="20" r="10.5" fill="none" stroke="var(--brand-series-2)" stroke-width="3" stroke-dasharray="45 66" stroke-linecap="round" />
                      <circle cx="20" cy="20" r="6" fill="none" stroke="var(--brand-series-3)" stroke-width="3" stroke-dasharray="22 38" stroke-linecap="round" />
                    </svg>
                  }
                  @case ('kpi') {
                    <div class="flex items-baseline gap-2 font-mono">
                      <span class="text-xl font-bold text-[var(--accent-color)]">42</span>
                      <span class="text-[9px] text-[var(--text-muted)]">8d · 84%</span>
                    </div>
                  }
                  @case ('bar') {
                    <div class="flex h-7 w-full items-end justify-between gap-1">
                      <span class="h-[45%] flex-1 rounded-t-sm bg-[var(--accent-color)]/45"></span>
                      <span class="h-[75%] flex-1 rounded-t-sm bg-[var(--accent-color)]/70"></span>
                      <span class="h-[35%] flex-1 rounded-t-sm bg-[var(--accent-color)]/35"></span>
                      <span class="h-[95%] flex-1 rounded-t-sm bg-[var(--accent-color)]"></span>
                      <span class="h-[65%] flex-1 rounded-t-sm bg-[var(--accent-color)]/60"></span>
                      <span class="h-[80%] flex-1 rounded-t-sm bg-[var(--accent-color)]/85"></span>
                    </div>
                  }
                  @case ('heatmap') {
                    <div class="grid w-full grid-cols-10 gap-1">
                      @for (lvl of heatmapLevels; track $index) {
                        <span
                          class="h-2.5 rounded-[2px]"
                          [style.background-color]="lvl === 0 ? 'rgba(238,227,225,0.08)' : 'var(--accent-color)'"
                          [style.opacity]="lvl === 0 ? 1 : 0.25 + lvl * 0.2"
                        ></span>
                      }
                    </div>
                  }
                  @case ('area') {
                    <svg viewBox="0 0 120 34" class="h-8 w-full">
                      <path
                        d="M2 28 L22 18 L44 22 L66 10 L88 15 L118 6"
                        fill="none"
                        stroke="var(--accent-color)"
                        stroke-width="2.2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                      <circle cx="66" cy="10" r="2.5" fill="var(--text-primary)" />
                      <circle cx="118" cy="6" r="2.5" fill="var(--accent-color)" />
                    </svg>
                  }
                  @case ('stacked-bar') {
                    <div class="flex h-3 w-full overflow-hidden rounded-full bg-[rgba(238,227,225,0.08)]">
                      <span class="w-[45%] bg-[var(--brand-series-1)]"></span>
                      <span class="w-[25%] bg-[var(--brand-series-2)]"></span>
                      <span class="w-[15%] bg-[var(--brand-series-3)]"></span>
                      <span class="w-[15%] bg-[var(--brand-series-4)]"></span>
                    </div>
                  }
                  @case ('goal-card') {
                    <div class="flex w-full items-center gap-2.5">
                      <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-[var(--accent-color)] font-mono text-[9px] font-bold text-[var(--accent-color)]">
                        75%
                      </span>
                      <div class="min-w-0 flex-1 space-y-1">
                        <span class="block h-1.5 w-3/4 rounded-full bg-[var(--text-primary)]/45"></span>
                        <span class="block h-1 w-1/2 rounded-full bg-[var(--text-muted)]/35"></span>
                      </div>
                    </div>
                  }
                  @case ('group-summary') {
                    <div class="grid w-full grid-cols-2 gap-1.5">
                      <div class="h-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-1">
                        <span class="block h-1 w-2/3 rounded-full bg-[var(--accent-color)]"></span>
                      </div>
                      <div class="h-6 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-1">
                        <span class="block h-1 w-1/2 rounded-full bg-[var(--text-primary)]/50"></span>
                      </div>
                    </div>
                  }
                  @case ('group-actions') {
                    <div class="grid w-full grid-cols-2 gap-1.5">
                      <div class="flex h-6 items-center justify-between rounded border border-[var(--accent-color)]/45 bg-[var(--bg-card)] px-1.5 font-mono text-[8px] text-[var(--accent-color)]">
                        <span>✓</span><span>100%</span>
                      </div>
                      <div class="flex h-6 items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 font-mono text-[8px] text-[var(--text-muted)]">
                        <span>−</span><span>+</span>
                      </div>
                    </div>
                  }
                }
              </div>
            </div>
          }
        </div>
      </aside>
    }
  `,
})
export class WidgetGalleryPanelComponent {
  readonly i18n = inject(I18nService);

  readonly open = input<boolean>(false);
  readonly startDragCreate = output<{ chartType: AnalyticsWidgetChartType; event: PointerEvent }>();
  readonly quickAdd = output<AnalyticsWidgetChartType>();
  readonly close = output<void>();

  readonly filter = signal<GalleryFilter>('all');
  readonly heatmapLevels = [0, 2, 3, 1, 4, 2, 0, 3, 4, 1, 2, 3, 4, 0, 2, 3, 1, 4, 2, 3];

  readonly filterTabs = computed((): SegmentedTabItem[] => [
    { id: 'all', label: this.i18n.t().analytics.galleryFilterAll },
    { id: 'interactive', label: this.i18n.t().analytics.galleryFilterInteractive },
    { id: 'readonly', label: this.i18n.t().analytics.galleryFilterReadOnly },
  ]);

  readonly entries = computed((): GalleryEntry[] => {
    const t = this.i18n.t().analytics;
    const labels: Record<AnalyticsWidgetChartType, string> = {
      todo: t.chartTodo,
      rings: t.chartRings,
      kpi: t.chartKpi,
      bar: t.chartBar,
      heatmap: t.chartHeatmap,
      area: t.chartArea,
      'stacked-bar': t.chartStacked,
      'goal-card': t.chartGoalCard,
      'group-summary': t.chartGroupSummary,
      'group-actions': t.chartGroupActions,
    };

    return ORDERED_TYPES.map((chartType) => {
      const spec = getWidgetSpec(chartType);
      return {
        chartType,
        label: labels[chartType],
        sizeLabel: `${spec.defaultSize.colSpan}×${spec.defaultSize.rowSpan}`,
        interactive: spec.interactive,
      };
    });
  });

  readonly filteredEntries = computed(() => {
    const f = this.filter();
    if (f === 'all') return this.entries();
    return this.entries().filter((e) => (f === 'interactive' ? e.interactive : !e.interactive));
  });

  onFilterChange(id: string): void {
    if (id === 'all' || id === 'interactive' || id === 'readonly') {
      this.filter.set(id);
    }
  }

  onCardPointerDown(event: PointerEvent, chartType: AnalyticsWidgetChartType): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('button')) {
      return;
    }
    this.startDragCreate.emit({ chartType, event });
  }
}
