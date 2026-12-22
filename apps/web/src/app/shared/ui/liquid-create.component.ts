import { Component, input, output } from '@angular/core';
import { LineIconComponent } from './line-icon.component';

/**
 * Panel flotante de creacion rapida con la misma estetica y transicion
 * (`animate-popover`) que `ProfilePopoverComponent`: sin borde azul y sin
 * animacion circular.
 */
@Component({
  selector: 'app-liquid-create',
  standalone: true,
  imports: [LineIconComponent],
  host: {
    class: 'contents',
    '(document:keydown.escape)': 'onEscape()',
  },
  template: `
    @if (open()) {
      <div
        class="pointer-events-auto fixed inset-0 z-20"
        (click)="openChange.emit(false)"
      ></div>
    }

    <div class="pointer-events-auto absolute bottom-4 right-4 z-30 flex flex-col items-end">
      @if (open()) {
        <div
          [class]="panelWidthClass()"
          class="animate-popover flex max-h-[75vh] flex-col overflow-hidden rounded-2xl border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl"
          (click)="$event.stopPropagation()"
        >
          <div class="flex shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5">
            <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
              {{ title() }}
            </span>
            <button
              type="button"
              (click)="openChange.emit(false)"
              aria-label="Close"
              class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <app-line-icon name="close" [size]="14" [strokeWidth]="2.5" />
            </button>
          </div>

          <div class="min-h-0 flex-1 overflow-y-auto p-4">
            <ng-content />
          </div>
        </div>
      } @else {
        <button
          type="button"
          [attr.data-testid]="triggerTestId()"
          (click)="openChange.emit(true)"
          [title]="triggerTitle() || title()"
          style="background-color: var(--accent-color); color: #FFFFFF"
          class="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full shadow-lg transition-transform duration-[180ms] ease-[cubic-bezier(0.34,1.22,0.64,1)] hover:scale-105 active:scale-95"
        >
          <app-line-icon name="plus" [size]="22" [strokeWidth]="3" />
        </button>
      }
    </div>
  `,
})
export class LiquidCreateComponent {
  readonly open = input.required<boolean>();
  readonly title = input.required<string>();
  readonly triggerTitle = input<string>('');
  readonly triggerTestId = input<string>('liquid-create-trigger');
  readonly panelWidthClass = input<string>('w-[300px] max-w-[calc(100vw-2rem)]');

  readonly openChange = output<boolean>();

  onEscape(): void {
    if (this.open()) {
      this.openChange.emit(false);
    }
  }
}
