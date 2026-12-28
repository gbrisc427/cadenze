import {
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { BRAND_COLORS } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { hexToHsv, hsvToHex, normalizeHexColor } from './color-picker.helper';

/**
 * Selector de color propio estilo Obsidian Frosted Liquid Glass (coherente con DatePickerComponent).
 * Reemplaza `<input type="color">` nativo con lienzo HSV 2D, barra de tono y campo HEX editable.
 */
@Component({
  selector: 'app-color-picker',
  standalone: true,
  host: { class: 'relative inline-block' },
  template: `
    <button
      type="button"
      data-testid="color-picker-trigger"
      (click)="toggleOpen()"
      [class.border-[var(--accent-color)]]="open()"
      class="glass-control inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-2.5 font-mono text-[11px] font-semibold text-[var(--text-primary)] outline-none focus-visible:border-[var(--accent-color)]"
    >
      <span
        class="h-4 w-4 shrink-0 rounded-full border border-white/20 shadow-inner"
        [style.background-color]="displayHex()"
      ></span>
      <span>{{ displayHex() }}</span>
      <span class="text-[10px] text-[var(--text-muted)]">▾</span>
    </button>

    @if (open()) {
      <div
        data-testid="color-picker-popover"
        class="glass-popover animate-popover absolute top-full z-50 mt-2 w-[264px] space-y-3 rounded-2xl p-3.5"
        [class.right-0]="align() === 'right'"
        [class.left-0]="align() === 'left'"
      >
        <!-- Lienzo 2D Saturacion x Brillo -->
        <div
          data-testid="color-picker-sv"
          role="presentation"
          (pointerdown)="onSvPointerDown($event)"
          (pointermove)="onSvPointerMove($event)"
          (pointerup)="onDragEnd()"
          (pointercancel)="onDragEnd()"
          [style.background-color]="'hsl(' + hue() + ', 100%, 50%)'"
          class="relative h-36 w-full cursor-crosshair touch-none select-none overflow-hidden rounded-xl border border-[var(--border-subtle)]"
        >
          <div
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(to right, #FFFFFF 0%, transparent 100%)"
          ></div>
          <div
            class="pointer-events-none absolute inset-0"
            style="background: linear-gradient(to top, #000000 0%, transparent 100%)"
          ></div>
          <span
            class="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45),0_2px_6px_rgba(0,0,0,0.5)]"
            [style.left.%]="sat() * 100"
            [style.top.%]="(1 - val()) * 100"
            [style.background-color]="displayHex()"
          ></span>
        </div>

        <!-- Barra de Tono (Hue 0..360) -->
        <div
          data-testid="color-picker-hue"
          role="presentation"
          (pointerdown)="onHuePointerDown($event)"
          (pointermove)="onHuePointerMove($event)"
          (pointerup)="onDragEnd()"
          (pointercancel)="onDragEnd()"
          style="background: linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)"
          class="relative h-3.5 w-full cursor-ew-resize touch-none select-none rounded-full border border-[var(--border-subtle)]"
        >
          <span
            class="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45),0_2px_6px_rgba(0,0,0,0.5)]"
            [style.left.%]="(hue() / 360) * 100"
            [style.background-color]="'hsl(' + hue() + ', 100%, 50%)'"
          ></span>
        </div>

        <!-- Fila HEX editable + restablecer -->
        <div class="flex items-center gap-2">
          <span
            class="h-8 w-8 shrink-0 rounded-lg border border-white/15 shadow-inner"
            [style.background-color]="displayHex()"
          ></span>

          <input
            type="text"
            maxlength="7"
            spellcheck="false"
            autocomplete="off"
            data-testid="color-picker-hex-input"
            [value]="hexDraft()"
            (input)="onHexInput($any($event.target).value)"
            (keydown.enter)="commitHexDraft()"
            (blur)="commitHexDraft()"
            class="glass-input h-8 min-w-0 flex-1 rounded-lg px-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] outline-none"
          />

          @if (showReset()) {
            <button
              type="button"
              data-testid="color-picker-reset"
              (click)="resetToDefault()"
              class="glass-control h-8 shrink-0 cursor-pointer rounded-lg px-2.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] transition-colors hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
            >
              {{ i18n.language() === 'en' ? 'Reset' : 'Base' }}
            </button>
          }
        </div>
      </div>
    }
  `,
})
export class ColorPickerComponent {
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly sound = inject(SoundEffectsService);
  readonly i18n = inject(I18nService);

  readonly value = input.required<string>();
  readonly defaultColor = input<string>(BRAND_COLORS.accentDefault);
  readonly align = input<'left' | 'right'>('left');

  readonly colorInput = output<string>();
  readonly colorCommit = output<string>();

  readonly open = signal(false);
  readonly hue = signal(203);
  readonly sat = signal(0.38);
  readonly val = signal(0.76);
  readonly hexDraft = signal<string>(BRAND_COLORS.accentDefault);

  private activeDrag: 'sv' | 'hue' | null = null;
  private lastEmittedHex = '';

  readonly displayHex = computed(() => hsvToHex(this.hue(), this.sat(), this.val()));
  readonly showReset = computed(
    () => this.displayHex().toUpperCase() !== this.defaultColor().toUpperCase(),
  );

  constructor() {
    effect(() => {
      const external = this.value();
      if (this.activeDrag !== null) return;
      const normalized = normalizeHexColor(external);
      if (!normalized) return;

      untracked(() => {
        if (normalized === this.displayHex() && normalized === this.hexDraft().toUpperCase()) {
          return;
        }
        const hsv = hexToHsv(normalized);
        this.hue.set(hsv.h);
        this.sat.set(hsv.s);
        this.val.set(hsv.v);
        this.hexDraft.set(normalized);
      });
    });
  }

  toggleOpen(): void {
    const next = !this.open();
    this.open.set(next);
    if (next) {
      this.sound.play('ui.panelOpen');
    }
  }

  @HostListener('document:pointerdown', ['$event'])
  onDocumentPointerDown(event: PointerEvent): void {
    if (!this.open()) return;
    const target = event.target as Node | null;
    if (target && !this.hostRef.nativeElement.contains(target)) {
      this.open.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.open()) {
      this.open.set(false);
    }
  }

  onSvPointerDown(event: PointerEvent): void {
    event.preventDefault();
    this.activeDrag = 'sv';
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.updateSvFromEvent(event);
  }

  onSvPointerMove(event: PointerEvent): void {
    if (this.activeDrag !== 'sv') return;
    this.updateSvFromEvent(event);
  }

  onHuePointerDown(event: PointerEvent): void {
    event.preventDefault();
    this.activeDrag = 'hue';
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.updateHueFromEvent(event);
  }

  onHuePointerMove(event: PointerEvent): void {
    if (this.activeDrag !== 'hue') return;
    this.updateHueFromEvent(event);
  }

  onDragEnd(): void {
    if (this.activeDrag === null) return;
    this.activeDrag = null;
    const hex = this.displayHex();
    this.hexDraft.set(hex);
    this.colorCommit.emit(hex);
  }

  onHexInput(raw: string): void {
    this.hexDraft.set(raw.toUpperCase());
    const normalized = normalizeHexColor(raw);
    if (!normalized) return;

    const hsv = hexToHsv(normalized);
    this.hue.set(hsv.h);
    this.sat.set(hsv.s);
    this.val.set(hsv.v);
    this.emitInput(normalized);
  }

  commitHexDraft(): void {
    const normalized = normalizeHexColor(this.hexDraft());
    if (!normalized) {
      this.hexDraft.set(this.displayHex());
      return;
    }

    const hsv = hexToHsv(normalized);
    this.hue.set(hsv.h);
    this.sat.set(hsv.s);
    this.val.set(hsv.v);
    this.hexDraft.set(normalized);
    this.sound.play('ui.select');
    this.colorCommit.emit(normalized);
  }

  resetToDefault(): void {
    const normalized = normalizeHexColor(this.defaultColor()) ?? BRAND_COLORS.accentDefault;
    const hsv = hexToHsv(normalized);
    this.hue.set(hsv.h);
    this.sat.set(hsv.s);
    this.val.set(hsv.v);
    this.hexDraft.set(normalized);
    this.sound.play('ui.select');
    this.colorInput.emit(normalized);
    this.colorCommit.emit(normalized);
  }

  private updateSvFromEvent(event: PointerEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const s = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, 1 - (event.clientY - rect.top) / rect.height));
    this.sat.set(s);
    this.val.set(v);
    const hex = this.displayHex();
    this.hexDraft.set(hex);
    this.emitInput(hex);
  }

  private updateHueFromEvent(event: PointerEvent): void {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    this.hue.set(ratio * 360);
    const hex = this.displayHex();
    this.hexDraft.set(hex);
    this.emitInput(hex);
  }

  private emitInput(hex: string): void {
    if (hex === this.lastEmittedHex) return;
    this.lastEmittedHex = hex;
    this.colorInput.emit(hex);
  }
}
