import { Component, computed, inject, input, output } from '@angular/core';
import { SoundEffectsService } from '../../core/services/sound-effects.service';

export interface SegmentedTabItem {
  id: string;
  label: string;
  count?: number;
}

/**
 * Pestanas con indicador deslizante elastico inspiradas en `kokonutui.com/docs/navigation/smooth-tab`.
 */
@Component({
  selector: 'app-segmented-tabs',
  standalone: true,
  template: `
    <div
      class="glass-well relative grid touch-pan-y select-none items-center rounded-xl p-1.5"
      [style.grid-template-columns]="'repeat(' + Math.max(1, tabs().length) + ', minmax(0, 1fr))'"
      (pointerdown)="onPointerDown($event)"
      (pointerup)="onPointerUp($event)"
      role="tablist"
    >
      @if (tabs().length > 0) {
        <span
          aria-hidden="true"
          class="glass-tab-thumb pointer-events-none absolute bottom-1.5 top-1.5 left-1.5 rounded-lg transition-transform duration-[280ms] ease-[cubic-bezier(0.34,1.28,0.64,1)]"
          [style.width]="'calc((100% - 12px) / ' + tabs().length + ')'"
          [style.transform]="'translateX(' + activeIndex() * 100 + '%)'"
        ></span>
      }

      @for (tab of tabs(); track tab.id) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="tab.id === activeId()"
          (click)="onSelectTab(tab.id)"
          class="relative z-10 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg font-semibold uppercase outline-none transition-colors duration-[220ms] focus-visible:ring-2 focus-visible:ring-[var(--accent-color)]"
          [class.px-2]="size() === 'sm'"
          [class.py-1.5]="size() === 'sm'"
          [class.text-[10px]]="size() === 'sm'"
          [class.tracking-wide]="size() === 'sm'"
          [class.px-4]="size() === 'md'"
          [class.py-2]="size() === 'md'"
          [class.text-[11px]]="size() === 'md'"
          [class.tracking-wider]="size() === 'md'"
          [class.text-[var(--text-primary)]]="tab.id === activeId()"
          [class.text-[var(--text-muted)]]="tab.id !== activeId()"
          [class.hover:text-[var(--text-primary)]]="tab.id !== activeId()"
        >
          <span class="truncate">{{ tab.label }}</span>
          @if (tab.count !== undefined) {
            <span class="font-mono text-[10px] text-[var(--accent-color)]">{{ tab.count }}</span>
          }
        </button>
      }
    </div>
  `,
})
export class SegmentedTabsComponent {
  private readonly sound = inject(SoundEffectsService);

  readonly tabs = input<ReadonlyArray<SegmentedTabItem>>([]);
  readonly activeId = input<string>('');
  readonly size = input<'sm' | 'md'>('md');

  readonly selectTab = output<string>();
  protected readonly Math = Math;
  private dragStartX: number | null = null;

  readonly activeIndex = computed(() => {
    const idx = this.tabs().findIndex((t) => t.id === this.activeId());
    return idx >= 0 ? idx : 0;
  });

  onSelectTab(id: string): void {
    if (id !== this.activeId()) {
      this.sound.play('ui.select');
    }
    this.selectTab.emit(id);
  }

  onPointerDown(event: PointerEvent): void {
    this.dragStartX = event.clientX;
  }

  onPointerUp(event: PointerEvent): void {
    if (this.dragStartX === null) return;
    const dx = event.clientX - this.dragStartX;
    this.dragStartX = null;

    if (Math.abs(dx) < 42) return;
    const list = this.tabs();
    if (list.length < 2) return;

    const current = this.activeIndex();
    const nextIdx = dx < 0 ? Math.min(list.length - 1, current + 1) : Math.max(0, current - 1);
    const next = list[nextIdx];
    if (next && next.id !== this.activeId()) {
      this.sound.play('ui.select');
      this.selectTab.emit(next.id);
    }
  }
}
