import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import {
  createAsciiWakeGrid,
  injectPointerWake,
  pickAsciiWakeChar,
  sampleCadenzeLogoCell,
  sampleRippleEnergy,
  spawnWaterRippleTrain,
  stepAsciiWakeGrid,
  type AsciiWakeGrid,
  type LogoCellSample,
} from './ascii-wake.helper';

const GRID_SIZE = 47;
const LOGO_SCALE = 1.04;
const WAKE_DECAY_RATE = 4.2;
const ASCII_HEAT_THRESHOLD = 0.12;
const TWO_PI = Math.PI * 2;

interface ThemePalette {
  accent: string;
  surfaceAux: string;
}

/**
 * Logotipo circular interactivo de CADENZE inspirado en Bencho ASCII Wake:
 * puntos halftone nitidos en reposo que mutan a glifos ASCII bajo la estela y las ondas.
 * Estrictamente enmascarado al circulo del logo (`r <= 1.0`).
 */
@Component({
  selector: 'app-ascii-wake-logo',
  standalone: true,
  host: { class: 'inline-flex items-center justify-center' },
  styles: `
    /* ══ ASCII wake ════════════════════════════════════════════ */
    .asc {
      position: relative;
      cursor: pointer;
      touch-action: none;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
      -webkit-user-select: none;
    }

    .asc-canvas {
      display: block;
      color: var(--accent-color, var(--text-primary));
    }
  `,
  template: `
    <div class="asc">
      <canvas
        #canvas
        role="img"
        aria-label="CADENZE"
        [style.width.px]="size()"
        [style.height.px]="size()"
        (pointermove)="onPointerMove($event)"
        (pointerdown)="onPointerDown($event)"
        (pointerleave)="onPointerLeave()"
        class="asc-canvas"
      ></canvas>
    </div>
  `,
})
export class AsciiWakeLogoComponent implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  readonly size = input<number>(300);
  readonly ripple = output<void>();

  private readonly grid: AsciiWakeGrid = createAsciiWakeGrid(GRID_SIZE, GRID_SIZE);
  private readonly samples: LogoCellSample[] = [];

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private lastPointerCell: { x: number; y: number } | null = null;
  private reducedMotion = false;
  private palette: ThemePalette = {
    accent: '#78a6c2',
    surfaceAux: '#1b435c',
  };

  constructor() {
    for (let row = 0; row < GRID_SIZE; row++) {
      const ny = (((row + 0.5) / GRID_SIZE) * 2 - 1) * LOGO_SCALE;
      for (let col = 0; col < GRID_SIZE; col++) {
        const nx = (((col + 0.5) / GRID_SIZE) * 2 - 1) * LOGO_SCALE;
        this.samples.push(sampleCadenzeLogoCell(nx, ny));
      }
    }

    this.destroyRef.onDestroy(() => {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    });
  }

  ngAfterViewInit(): void {
    this.reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.syncPalette();
    this.renderFrame();

    if (!this.reducedMotion) {
      spawnWaterRippleTrain(this.grid, (GRID_SIZE - 1) / 2, (GRID_SIZE - 1) / 2, {
        maxRadius: GRID_SIZE + 4,
        speed: 30,
        strength: 0.85,
        bandWidth: 1.75,
        count: 3,
        delayStepScale: 0.82,
      });
      this.ensureLoop();
    }
  }

  onPointerMove(event: PointerEvent): void {
    const cell = this.eventToCell(event);
    if (!cell) {
      this.grid.pointerX = null;
      this.grid.pointerY = null;
      this.lastPointerCell = null;
      return;
    }

    if (this.reducedMotion) return;

    injectPointerWake(
      this.grid,
      cell.x,
      cell.y,
      this.lastPointerCell?.x ?? null,
      this.lastPointerCell?.y ?? null,
      4.8,
      0.74,
    );
    this.lastPointerCell = cell;
    this.ensureLoop();
  }

  onPointerDown(event: PointerEvent): void {
    const cell = this.eventToCell(event);
    if (!cell) return;

    event.stopPropagation();
    this.ripple.emit();
    if (this.reducedMotion) return;

    spawnWaterRippleTrain(this.grid, cell.x, cell.y, {
      maxRadius: GRID_SIZE + 4,
      speed: 34,
      strength: 1.0,
      bandWidth: 1.85,
      count: 4,
      delayStepScale: 0.82,
    });
    this.lastPointerCell = cell;
    this.ensureLoop();
  }

  onPointerLeave(): void {
    this.grid.pointerX = null;
    this.grid.pointerY = null;
    this.lastPointerCell = null;
  }

  private eventToCell(event: PointerEvent): { x: number; y: number } | null {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;

    const u = (event.clientX - rect.left) / rect.width;
    const v = (event.clientY - rect.top) / rect.height;
    const nx = (u * 2 - 1) * LOGO_SCALE;
    const ny = (v * 2 - 1) * LOGO_SCALE;

    // Hit-test estrictamente circular: no responde fuera del sello de CADENZE.
    if (Math.hypot(nx, ny) > 1.0) {
      return null;
    }

    return {
      x: Math.max(0, Math.min(GRID_SIZE - 1, u * (GRID_SIZE - 1))),
      y: Math.max(0, Math.min(GRID_SIZE - 1, v * (GRID_SIZE - 1))),
    };
  }

  private syncPalette(): void {
    if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return;
    const styles = getComputedStyle(document.documentElement);
    this.palette = {
      accent: styles.getPropertyValue('--accent-color').trim() || '#78a6c2',
      surfaceAux: styles.getPropertyValue('--surface-aux').trim() || '#1b435c',
    };
  }

  private ensureLoop(): void {
    if (this.rafId !== null || typeof requestAnimationFrame !== 'function') return;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame((now) => this.tick(now));
  }

  private tick(now: number): void {
    const dt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;

    this.syncPalette();
    const { isIdle } = stepAsciiWakeGrid(this.grid, dt, WAKE_DECAY_RATE);
    this.renderFrame();

    if (isIdle) {
      this.rafId = null;
      return;
    }

    this.rafId = requestAnimationFrame((next) => this.tick(next));
  }

  private renderFrame(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return;

    const logicalSize = Math.max(120, this.size());
    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const pixelSize = Math.round(logicalSize * dpr);

    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, logicalSize, logicalSize);

    const cell = logicalSize / GRID_SIZE;
    const fontSize = Math.max(7, Math.round(cell * 1.38));
    ctx.font = `600 ${fontSize}px "Source Code Pro", ui-monospace, SFMono-Regular, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const hasRings = this.grid.rings.length > 0;
    for (let row = 0; row < GRID_SIZE; row++) {
      const cy = (row + 0.5) * cell;
      const rowOffset = row * GRID_SIZE;

      for (let col = 0; col < GRID_SIZE; col++) {
        const idx = rowOffset + col;
        const sample = this.samples[idx];
        if (sample.zone === 'outside' || sample.dotScale <= 0) {
          continue;
        }

        const cx = (col + 0.5) * cell;
        const wakeHeat = this.grid.heat[idx];
        const rippleEnergy = hasRings ? sampleRippleEnergy(this.grid.rings, col, row) : 0;
        const heat = wakeHeat > rippleEnergy ? wakeHeat : rippleEnergy;

        if (heat < ASCII_HEAT_THRESHOLD) {
          const radius = cell * 0.46 * sample.dotScale;
          if (sample.zone === 'outer-ring') {
            ctx.fillStyle = this.palette.accent;
            ctx.globalAlpha = 0.94;
          } else if (sample.zone === 'inner-disc') {
            ctx.fillStyle = this.palette.accent;
            ctx.globalAlpha = 0.86;
          } else if (sample.zone === 'outer-disc') {
            ctx.fillStyle = this.palette.surfaceAux;
            ctx.globalAlpha = 0.88;
          } else {
            ctx.fillStyle = this.palette.surfaceAux;
            ctx.globalAlpha = 0.34;
          }

          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, TWO_PI);
          ctx.fill();
          continue;
        }

        const glyph = pickAsciiWakeChar(heat);
        if (sample.zone === 'c-glyph') {
          ctx.fillStyle = heat > 0.6 ? this.palette.accent : this.palette.surfaceAux;
          ctx.globalAlpha = Math.min(0.65, 0.25 + heat * 0.35);
        } else if (sample.zone === 'outer-disc') {
          ctx.fillStyle = heat > 0.35 ? this.palette.accent : this.palette.surfaceAux;
          ctx.globalAlpha = Math.min(0.84, 0.46 + heat * 0.38);
        } else {
          ctx.fillStyle = this.palette.accent;
          ctx.globalAlpha = Math.min(0.96, 0.68 + heat * 0.28);
        }

        ctx.fillText(glyph, cx, cy);
      }
    }

    ctx.restore();
  }
}
