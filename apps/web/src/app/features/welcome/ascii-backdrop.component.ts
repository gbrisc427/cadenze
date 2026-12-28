import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  computeFarthestCornerRadius,
  createAsciiWakeGrid,
  injectPointerWake,
  pickAsciiWakeChar,
  sampleRippleEnergy,
  sampleWaterSurfaceWave,
  spawnWaterRippleTrain,
  stepAsciiWakeGrid,
  type AsciiWakeGrid,
} from './ascii-wake.helper';

const CELL_PITCH = 14;
const WATER_DECAY_RATE = 3.6;
const ASCII_HEAT_THRESHOLD = 0.14;
const IDLE_FRAME_INTERVAL_MS = 33;
const TWO_PI = Math.PI * 2;

interface WaterPalette {
  accent: string;
  surfaceAux: string;
}

/**
 * Superficie de agua halftone continua a pantalla completa inspirada en Bencho:
 * olas suaves en puntos circulares que mutan temporalmente a glifos ASCII con
 * la estela del raton o al pulsar en el fondo.
 */
@Component({
  selector: 'app-ascii-backdrop',
  standalone: true,
  host: {
    class: 'pointer-events-none absolute inset-0 overflow-hidden select-none',
    'aria-hidden': 'true',
  },
  template: `<canvas #canvas class="block h-full w-full"></canvas>`,
})
export class AsciiBackdropComponent implements AfterViewInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostRef = inject(ElementRef<HTMLElement>);
  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('canvas');

  readonly pointer = input<{ x: number; y: number } | null>(null);
  readonly ripple = input<{ x: number; y: number; seq: number } | null>(null);

  private grid: AsciiWakeGrid = createAsciiWakeGrid(1, 1);
  private width = 0;
  private height = 0;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private lastRenderTimestamp = 0;
  private elapsedSeconds = 0;
  private hasWakeEnergy = false;
  private lastPointerCell: { x: number; y: number } | null = null;
  private lastRippleSeq = -1;
  private resizeObserver: ResizeObserver | null = null;
  private reducedMotion = false;
  private palette: WaterPalette = {
    accent: '#78a6c2',
    surfaceAux: '#1b435c',
  };

  constructor() {
    effect(() => {
      const point = this.pointer();
      if (!point) {
        this.grid.pointerX = null;
        this.grid.pointerY = null;
        this.lastPointerCell = null;
        return;
      }

      if (this.reducedMotion || this.width <= 0 || this.height <= 0) return;

      const cell = this.toCell(point.x, point.y);
      if (!cell) {
        this.grid.pointerX = null;
        this.grid.pointerY = null;
        this.lastPointerCell = null;
        return;
      }

      injectPointerWake(
        this.grid,
        cell.x,
        cell.y,
        this.lastPointerCell?.x ?? null,
        this.lastPointerCell?.y ?? null,
        4.6,
        0.58,
      );
      this.lastPointerCell = cell;
      this.hasWakeEnergy = true;
    });

    effect(() => {
      const wave = this.ripple();
      if (!wave || wave.seq === this.lastRippleSeq) return;
      this.lastRippleSeq = wave.seq;

      if (this.reducedMotion || this.width <= 0 || this.height <= 0) return;

      const cell = this.toCell(wave.x, wave.y);
      if (!cell) return;

      const fullScreenRadius = computeFarthestCornerRadius(
        this.grid.cols,
        this.grid.rows,
        cell.x,
        cell.y,
        6,
      );
      spawnWaterRippleTrain(this.grid, cell.x, cell.y, {
        maxRadius: fullScreenRadius,
        speed: 30,
        strength: 1.0,
        bandWidth: 1.9,
        count: 4,
      });
      this.hasWakeEnergy = true;
    });

    this.destroyRef.onDestroy(() => {
      this.resizeObserver?.disconnect();
      this.resizeObserver = null;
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
    this.measureAndRebuild();

    if (typeof ResizeObserver === 'function') {
      this.resizeObserver = new ResizeObserver(() => {
        this.measureAndRebuild();
      });
      this.resizeObserver.observe(this.hostRef.nativeElement);
    }

    if (!this.reducedMotion) {
      this.startLoop();
    }
  }

  private toCell(clientX: number, clientY: number): { x: number; y: number } | null {
    const rect = this.hostRef.nativeElement.getBoundingClientRect();
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    if (lx < 0 || ly < 0 || lx > rect.width || ly > rect.height) {
      return null;
    }

    return {
      x: (lx / rect.width) * (this.grid.cols - 1),
      y: (ly / rect.height) * (this.grid.rows - 1),
    };
  }

  private measureAndRebuild(): void {
    const rect = this.hostRef.nativeElement.getBoundingClientRect();
    const width = Math.max(0, Math.round(rect.width));
    const height = Math.max(0, Math.round(rect.height));
    if (width === 0 || height === 0) return;

    const cols = Math.max(16, Math.ceil(width / CELL_PITCH));
    const rows = Math.max(12, Math.ceil(height / CELL_PITCH));

    this.width = width;
    this.height = height;

    if (cols !== this.grid.cols || rows !== this.grid.rows) {
      this.grid = createAsciiWakeGrid(cols, rows);
    }

    this.renderFrame();
  }

  private syncPalette(): void {
    if (typeof document === 'undefined' || typeof getComputedStyle !== 'function') return;
    const styles = getComputedStyle(document.documentElement);
    this.palette = {
      accent: styles.getPropertyValue('--accent-color').trim() || '#78a6c2',
      surfaceAux: styles.getPropertyValue('--surface-aux').trim() || '#1b435c',
    };
  }

  private startLoop(): void {
    if (this.rafId !== null || typeof requestAnimationFrame !== 'function') return;
    this.lastTimestamp = performance.now();
    this.lastRenderTimestamp = 0;
    this.rafId = requestAnimationFrame((now) => this.tick(now));
  }

  private tick(now: number): void {
    const dt = Math.max(0, Math.min(0.1, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;
    this.elapsedSeconds += dt;

    if (this.hasWakeEnergy) {
      const { isIdle } = stepAsciiWakeGrid(this.grid, dt, WATER_DECAY_RATE);
      this.hasWakeEnergy = !isIdle;
    }

    // ~60 fps con estela/onda activa; ~30 fps en oleaje ambiental en calma.
    const shouldRender =
      this.hasWakeEnergy || now - this.lastRenderTimestamp >= IDLE_FRAME_INTERVAL_MS;
    if (shouldRender) {
      this.syncPalette();
      this.renderFrame();
      this.lastRenderTimestamp = now;
    }

    this.rafId = requestAnimationFrame((next) => this.tick(next));
  }

  private renderFrame(): void {
    const canvas = this.canvasRef()?.nativeElement;
    if (!canvas || this.width <= 0 || this.height <= 0) return;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return;

    const dpr = typeof window !== 'undefined' ? Math.min(2, window.devicePixelRatio || 1) : 1;
    const pxW = Math.round(this.width * dpr);
    const pxH = Math.round(this.height * dpr);

    if (canvas.width !== pxW || canvas.height !== pxH) {
      canvas.width = pxW;
      canvas.height = pxH;
    }

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.font = '600 11px "Source Code Pro", ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const { cols, rows, heat, rings } = this.grid;
    const hasRings = rings.length > 0;
    const stepX = this.width / cols;
    const stepY = this.height / rows;
    const invCols = 1 / Math.max(1, cols - 1);
    const invRows = 1 / Math.max(1, rows - 1);

    for (let row = 0; row < rows; row++) {
      const ny = row * invRows * 2 - 1;
      const cy = (row + 0.5) * stepY;
      const rowOffset = row * cols;

      for (let col = 0; col < cols; col++) {
        const nx = col * invCols * 2 - 1;
        const cx = (col + 0.5) * stepX;
        const wakeHeat = heat[rowOffset + col];
        const rippleEnergy = hasRings ? sampleRippleEnergy(rings, col, row) : 0;
        const combinedHeat = wakeHeat > rippleEnergy ? wakeHeat : rippleEnergy;
        const wave = sampleWaterSurfaceWave(nx, ny, this.elapsedSeconds);

        if (combinedHeat >= ASCII_HEAT_THRESHOLD) {
          if (rippleEnergy >= wakeHeat) {
            ctx.fillStyle = rippleEnergy > 0.32 ? this.palette.accent : this.palette.surfaceAux;
            ctx.globalAlpha = Math.min(
              0.54,
              (0.18 + rippleEnergy * 0.38) * (0.65 + 0.35 * wave.centerAttenuation),
            );
          } else {
            ctx.fillStyle = wakeHeat > 0.32 ? this.palette.accent : this.palette.surfaceAux;
            ctx.globalAlpha = Math.min(
              0.48,
              (0.16 + wakeHeat * 0.34) * (0.55 + 0.45 * wave.centerAttenuation),
            );
          }
          ctx.fillText(pickAsciiWakeChar(combinedHeat), cx, cy);
          continue;
        }

        const dotLift = rippleEnergy > 0.03 ? rippleEnergy * 3.8 : 0;
        const dotRadius =
          (0.4 + Math.pow(wave.height, 1.35) * 3.4) * (0.72 + 0.28 * wave.centerAttenuation) +
          dotLift;
        if (dotRadius < 0.55) continue;

        ctx.fillStyle =
          rippleEnergy > 0.03 || wave.height > 0.68 ? this.palette.accent : this.palette.surfaceAux;
        ctx.globalAlpha = Math.min(
          0.46,
          (0.08 + wave.height * 0.34) * wave.centerAttenuation + rippleEnergy * 0.28,
        );
        ctx.beginPath();
        ctx.arc(cx, cy, dotRadius, 0, TWO_PI);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}
