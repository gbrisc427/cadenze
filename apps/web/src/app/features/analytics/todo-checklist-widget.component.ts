import { Component, OnDestroy, inject, input, output, signal } from '@angular/core';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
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
 * Widget TO-DO LIST fiel a `https://bencho.dev/blocks/checklist`:
 * - Checkbox tactil con fisica spring (scale pop al marcar).
 * - Tick SVG dibujado con stroke-dashoffset.
 * - Tachado horizontal animado sobre el texto.
 * - Ventana de 2 segundos para desmarcar antes de eliminarse de la lista.
 * - Unico widget con scroll vertical interno.
 */
@Component({
  selector: 'app-todo-checklist-widget',
  standalone: true,
  imports: [LineIconComponent],
  host: { class: 'flex min-h-0 flex-1 flex-col' },
  styles: `
    @keyframes checkPop {
      0% { transform: scale(0.86); }
      50% { transform: scale(1.12); }
      100% { transform: scale(1); }
    }
    @keyframes tickDraw {
      from { stroke-dashoffset: 24; }
      to { stroke-dashoffset: 0; }
    }
    @keyframes strikeDraw {
      from { transform: scaleX(0); }
      to { transform: scaleX(1); }
    }
    @keyframes countdownShrink {
      from { transform: scaleX(1); }
      to { transform: scaleX(0); }
    }
    .todo-box-checked {
      animation: checkPop 280ms cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    }
    .todo-tick-path {
      stroke-dasharray: 24;
      stroke-dashoffset: 24;
      animation: tickDraw 240ms cubic-bezier(0.22, 1, 0.36, 1) 40ms forwards;
    }
    .todo-strike-line {
      transform-origin: left center;
      animation: strikeDraw 240ms cubic-bezier(0.22, 1, 0.36, 1) 60ms forwards;
    }
    .todo-countdown-bar {
      transform-origin: left center;
      animation: countdownShrink 2000ms linear forwards;
    }
    @media (prefers-reduced-motion: reduce) {
      .todo-box-checked,
      .todo-tick-path,
      .todo-strike-line,
      .todo-countdown-bar {
        animation: none;
        stroke-dashoffset: 0;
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
          class="glass-input min-w-0 flex-1 rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
        />
        <button
          type="button"
          data-testid="todo-widget-add"
          (click)="addItem()"
          [disabled]="!draftText().trim()"
          style="background-color: var(--accent-color); color: var(--bg-primary)"
          class="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Add task"
        >
          <app-line-icon name="plus" [size]="14" [strokeWidth]="2.6" />
        </button>
      </div>

      <div
        data-testid="todo-widget-list"
        class="min-h-0 flex-1 overflow-y-auto pr-0.5"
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
              class="group/row relative flex w-full cursor-pointer items-center gap-3 overflow-hidden py-2.5 px-1 text-left transition-colors hover:bg-white/[0.02]"
            >
              <!-- Checkbox estilo Bencho con spring pop y tick dibujado -->
              <span
                class="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[6px] border-[1.5px] transition-colors duration-150"
                [class.todo-box-checked]="isPending"
                [style.background-color]="isPending ? 'var(--accent-color)' : 'transparent'"
                [style.border-color]="isPending ? 'var(--accent-color)' : 'var(--border-strong)'"
              >
                @if (isPending) {
                  <svg viewBox="0 0 20 20" fill="none" class="h-3 w-3">
                    <path
                      d="M4.5 10.5L8.2 14.2L15.5 6.5"
                      stroke="var(--bg-primary)"
                      stroke-width="2.6"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      class="todo-tick-path"
                    />
                  </svg>
                }
              </span>

              <!-- Texto con tachado animado suave -->
              <span
                class="relative min-w-0 flex-1 text-[13px] leading-snug transition-opacity duration-200"
                [class.opacity-45]="isPending"
                [class.text-[var(--text-muted)]]="isPending"
                [class.text-[var(--text-primary)]]="!isPending"
              >
                <span class="relative inline-block max-w-full break-words">
                  {{ item.text }}
                  @if (isPending) {
                    <span
                      aria-hidden="true"
                      class="todo-strike-line pointer-events-none absolute left-0 right-0 top-1/2 h-[1.5px] rounded-full bg-current"
                    ></span>
                  }
                </span>
              </span>

              <!-- Barra fina inferior de cuenta atras 2s -->
              @if (isPending) {
                <span
                  aria-hidden="true"
                  class="todo-countdown-bar pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--accent-color)]/80"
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
  private readonly sound = inject(SoundEffectsService);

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
    this.sound.play('entity.create');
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
      this.sound.play('habit.uncheck');
      return;
    }

    this.sound.play('todo.complete');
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
