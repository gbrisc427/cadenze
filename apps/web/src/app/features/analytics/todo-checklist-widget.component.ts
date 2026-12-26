import { Component, OnDestroy, inject, input, output, signal } from '@angular/core';
import type { TodoChecklistItem } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent } from '../../shared/ui/line-icon.component';

const REMOVAL_DELAY_MS = 2000;

function generateTodoId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `todo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Widget TO-DO LIST inspirado en `bencho.dev/blocks/checklist`:
 * unico widget con scroll vertical interno. Al marcar una tarea se anima el
 * tachado y se abre una ventana de 2 segundos para desmarcar antes de borrarla.
 */
@Component({
  selector: 'app-todo-checklist-widget',
  standalone: true,
  imports: [LineIconComponent],
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  styles: `
    @keyframes strikeDraw {
      from {
        transform: scaleX(0);
      }
      to {
        transform: scaleX(1);
      }
    }
    @keyframes countdownShrink {
      from {
        transform: scaleX(1);
      }
      to {
        transform: scaleX(0);
      }
    }
    .todo-strike-line {
      transform-origin: left center;
      animation: strikeDraw 220ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .todo-countdown-bar {
      transform-origin: left center;
      animation: countdownShrink 2000ms linear forwards;
    }
    @media (prefers-reduced-motion: reduce) {
      .todo-strike-line,
      .todo-countdown-bar {
        animation: none;
      }
    }
  `,
  template: `
    <div class="flex min-h-0 flex-1 flex-col gap-2.5">
      <div class="flex shrink-0 items-center gap-1.5">
        <input
          type="text"
          data-testid="todo-widget-input"
          [value]="draftText()"
          (input)="draftText.set($any($event.target).value)"
          (keydown.enter)="addItem()"
          [placeholder]="i18n.t().analytics.todoPlaceholder"
          maxlength="160"
          class="min-w-0 flex-1 rounded-lg border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-colors focus:border-[var(--accent-color)]"
        />
        <button
          type="button"
          data-testid="todo-widget-add"
          (click)="addItem()"
          [disabled]="!draftText().trim()"
          style="background-color: var(--accent-color); color: var(--bg-primary)"
          class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Add task"
        >
          <app-line-icon name="plus" [size]="14" [strokeWidth]="2.6" />
        </button>
      </div>

      <div
        data-testid="todo-widget-list"
        class="min-h-0 flex-1 space-y-1.5 overflow-y-auto pr-0.5"
      >
        @if (items().length === 0) {
          <p class="py-6 text-center text-xs text-[var(--text-muted)]">
            {{ i18n.t().analytics.todoEmpty }}
          </p>
        } @else {
          @for (item of items(); track item.id) {
            @let isPending = pendingRemovalIds().has(item.id);
            <button
              type="button"
              [attr.data-testid]="'todo-item-' + item.id"
              (click)="toggleItem(item.id)"
              [class.border-[var(--accent-color)]]="isPending"
              [class.opacity-65]="isPending"
              class="relative flex w-full cursor-pointer items-start gap-2.5 overflow-hidden rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-left transition-all duration-150 hover:border-[var(--border-strong)]"
            >
              <span
                class="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors"
                [style.background-color]="isPending ? 'var(--accent-color)' : 'transparent'"
                [style.border-color]="isPending ? 'var(--accent-color)' : 'var(--border-strong)'"
              >
                @if (isPending) {
                  <app-line-icon name="check" [size]="11" [strokeWidth]="3" class="text-[var(--bg-primary)]" />
                }
              </span>

              <span class="relative min-w-0 flex-1 text-xs leading-snug text-[var(--text-primary)]">
                <span class="break-words">{{ item.text }}</span>
                @if (isPending) {
                  <span
                    aria-hidden="true"
                    class="todo-strike-line pointer-events-none absolute left-0 right-0 top-1/2 h-[1.5px] bg-[var(--accent-color)]"
                  ></span>
                }
              </span>

              @if (isPending) {
                <span
                  aria-hidden="true"
                  class="todo-countdown-bar pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--accent-color)]"
                ></span>
              }
            </button>
          }
        }
      </div>

      @if (rowSpan() >= 5 || pendingRemovalIds().size > 0) {
        <div class="flex shrink-0 items-center justify-between border-t border-[var(--border-divider)] pt-1.5 font-mono text-[10px] text-[var(--text-muted)]">
          <span>{{ items().length - pendingRemovalIds().size }} {{ i18n.t().analytics.todoPendingCount }}</span>
          @if (pendingRemovalIds().size > 0) {
            <span class="text-[var(--accent-color)]">{{ i18n.t().analytics.todoUndoHint }}</span>
          }
        </div>
      }
    </div>
  `,
})
export class TodoChecklistWidgetComponent implements OnDestroy {
  readonly i18n = inject(I18nService);

  readonly items = input<ReadonlyArray<TodoChecklistItem>>([]);
  readonly rowSpan = input<number>(3);
  readonly itemsChange = output<TodoChecklistItem[]>();

  readonly draftText = signal('');
  readonly pendingRemovalIds = signal<Set<string>>(new Set());

  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  ngOnDestroy(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
  }

  addItem(): void {
    const text = this.draftText().trim();
    if (!text) return;
    const nextItem: TodoChecklistItem = {
      id: generateTodoId(),
      text,
      createdAt: new Date().toISOString(),
    };
    this.draftText.set('');
    this.itemsChange.emit([...this.items(), nextItem]);
  }

  toggleItem(id: string): void {
    if (this.pendingRemovalIds().has(id)) {
      const existingTimer = this.timers.get(id);
      if (existingTimer) {
        clearTimeout(existingTimer);
        this.timers.delete(id);
      }
      this.pendingRemovalIds.update((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      return;
    }

    this.pendingRemovalIds.update((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });

    const timer = setTimeout(() => {
      this.timers.delete(id);
      this.pendingRemovalIds.update((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      const remaining = this.items().filter((item) => item.id !== id);
      this.itemsChange.emit(remaining);
    }, REMOVAL_DELAY_MS);

    this.timers.set(id, timer);
  }
}
