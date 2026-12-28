import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { RollingNumberComponent } from './rolling-number.component';

/**
 * Contador tipo odometro inspirado en `bencho.dev/blocks/rolling-counter`:
 * los digitos ruedan por columna, permiten escritura directa al hacer clic
 * y cambian al color de acento al alcanzar el umbral.
 */
@Component({
  selector: 'app-rolling-counter',
  standalone: true,
  imports: [RollingNumberComponent],
  template: `
    <div class="inline-flex items-center gap-2">
      <button
        type="button"
        data-testid="habit-dec-btn"
        (click)="stepOnce(-1)"
        (pointerdown)="startHold(-1)"
        (pointerup)="stopHold()"
        (pointerleave)="stopHold()"
        (pointercancel)="stopHold()"
        class="glass-control flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg font-mono text-sm font-bold text-[var(--text-primary)] transition-transform duration-[140ms] hover:border-[var(--accent-color)] active:scale-95"
      >
        −
      </button>

      <div
        (click)="!editing() && startEditing()"
        [class.cursor-text]="!editing()"
        class="glass-well inline-flex min-w-[3.25rem] items-center justify-center rounded-lg px-2.5 py-1 font-mono transition-colors hover:border-[var(--border-strong)]"
        [style.border-color]="editing() || reachedThreshold() ? 'var(--accent-color)' : null"
      >
        @if (editing()) {
          <input
            #valueInput
            type="text"
            inputmode="numeric"
            data-testid="rolling-counter-input"
            [value]="draftValue()"
            (input)="draftValue.set($any($event.target).value)"
            (keydown.enter)="commitEditing()"
            (keydown.escape)="cancelEditing()"
            (blur)="commitEditing()"
            class="h-5 w-11 bg-transparent text-center font-mono text-sm font-bold leading-5 text-[var(--text-primary)] outline-none"
          />
        } @else {
          <span
            class="inline-flex h-5 items-center text-sm font-bold leading-5"
            [style.color]="reachedThreshold() ? 'var(--accent-color)' : 'var(--text-primary)'"
            data-testid="rolling-counter-value"
          >
            <app-rolling-number [value]="safeValue()" />
          </span>
        }
      </div>

      <button
        type="button"
        data-testid="habit-inc-btn"
        (click)="stepOnce(1)"
        (pointerdown)="startHold(1)"
        (pointerup)="stopHold()"
        (pointerleave)="stopHold()"
        (pointercancel)="stopHold()"
        class="glass-control flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg font-mono text-sm font-bold text-[var(--text-primary)] transition-transform duration-[140ms] hover:border-[var(--accent-color)] active:scale-95"
      >
        +
      </button>

      @if (unit()) {
        <span class="ml-0.5 font-mono text-[11px] font-medium text-[var(--text-muted)]">
          {{ unit() }}
        </span>
      }
    </div>
  `,
})
export class RollingCounterComponent implements OnDestroy {
  private readonly sound = inject(SoundEffectsService);
  @ViewChild('valueInput') private valueInput?: ElementRef<HTMLInputElement>;

  readonly value = input<number>(0);
  readonly threshold = input<number>(1);
  readonly unit = input<string>('');

  readonly valueChange = output<number>();

  readonly editing = signal(false);
  readonly draftValue = signal('');

  private holdTimeout: ReturnType<typeof setTimeout> | null = null;
  private holdInterval: ReturnType<typeof setInterval> | null = null;
  private holdTriggered = false;

  readonly reachedThreshold = computed(() => this.value() >= Math.max(1, this.threshold()));
  readonly safeValue = computed(() => Math.max(0, Math.floor(this.value())));

  ngOnDestroy(): void {
    this.stopHold();
  }

  startEditing(): void {
    this.stopHold();
    this.draftValue.set(String(Math.max(0, Math.floor(this.value()))));
    this.editing.set(true);
    queueMicrotask(() => {
      const el = this.valueInput?.nativeElement;
      if (el) {
        el.focus();
        el.select();
      }
    });
  }

  commitEditing(): void {
    if (!this.editing()) {
      return;
    }
    const raw = this.draftValue().trim();
    this.editing.set(false);
    if (raw === '') {
      return;
    }
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) {
      return;
    }
    const next = Math.max(0, Math.floor(parsed));
    if (next !== Math.max(0, Math.floor(this.value()))) {
      this.valueChange.emit(next);
    }
  }

  cancelEditing(): void {
    this.editing.set(false);
  }

  stepOnce(delta: number): void {
    if (this.holdTriggered) {
      this.holdTriggered = false;
      return;
    }
    this.emitDelta(delta);
  }

  startHold(delta: number): void {
    this.stopHold();
    this.holdTriggered = false;
    this.holdTimeout = setTimeout(() => {
      this.holdTriggered = true;
      this.emitDelta(delta);
      this.holdInterval = setInterval(() => this.emitDelta(delta), 110);
    }, 380);
  }

  stopHold(): void {
    if (this.holdTimeout !== null) {
      clearTimeout(this.holdTimeout);
      this.holdTimeout = null;
    }
    if (this.holdInterval !== null) {
      clearInterval(this.holdInterval);
      this.holdInterval = null;
    }
  }

  private emitDelta(delta: number): void {
    const next = Math.max(0, Math.floor(this.value()) + delta);
    if (next !== Math.floor(this.value())) {
      this.sound.play(delta > 0 ? 'counter.increment' : 'counter.decrement');
    }
    this.valueChange.emit(next);
  }
}
