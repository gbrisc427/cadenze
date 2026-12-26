import type { AnalyticsWidgetConfig } from '@cadenze/shared';
import { getAllowedSizesForChart } from './analytics-widget-specs';

export const GRID_COLUMNS = 6;
export const GRID_ROW_HEIGHT = 120;
export const GRID_GAP = 16;

export type ResizeAxis = 'e' | 's' | 'se';

export interface WidgetSize {
  colSpan: number;
  rowSpan: number;
}

export interface GridRect {
  colStart: number;
  rowStart: number;
  colSpan: number;
  rowSpan: number;
}

export interface PlacedAnalyticsWidget extends AnalyticsWidgetConfig {
  colStart: number;
  rowStart: number;
}

/**
 * Catalogo completo de los 36 tamaños del grid 6x6 (columnas x filas: 1..6 x 1..6).
 */
export const ALLOWED_WIDGET_SIZES: ReadonlyArray<WidgetSize> = Array.from(
  { length: 6 },
  (_, c) => c + 1,
).flatMap((colSpan) =>
  Array.from({ length: 6 }, (_, r) => ({ colSpan, rowSpan: r + 1 })),
);

export function isAllowedWidgetSize(
  colSpan: number,
  rowSpan: number,
  allowedSizes: ReadonlyArray<WidgetSize> = ALLOWED_WIDGET_SIZES,
): boolean {
  return allowedSizes.some((s) => s.colSpan === colSpan && s.rowSpan === rowSpan);
}

/**
 * Ajusta un tamaño objetivo al catalogo permitido respetando el eje arrastrado:
 * - 'e': bloquea rowSpan y solo cambia colSpan dentro de las opciones validas para esa fila.
 * - 's': bloquea colSpan y solo cambia rowSpan dentro de las opciones validas para ese ancho.
 * - 'se': elige la pareja valida mas cercana dentro de los limites de columna.
 */
export function snapAllowedWidgetSize(
  targetCol: number,
  targetRow: number,
  axis: ResizeAxis,
  currentCol: number,
  currentRow: number,
  maxColSpan: number = GRID_COLUMNS,
  allowedSizes: ReadonlyArray<WidgetSize> = ALLOWED_WIDGET_SIZES,
): WidgetSize {
  const maxCol = Math.max(1, Math.min(GRID_COLUMNS, maxColSpan));
  const bounded = allowedSizes.filter((s) => s.colSpan <= maxCol);
  if (bounded.length === 0) {
    return allowedSizes[0] ?? { colSpan: 1, rowSpan: 1 };
  }

  let candidates: ReadonlyArray<WidgetSize> = bounded;

  if (axis === 'e') {
    const sameRow = bounded.filter((s) => s.rowSpan === currentRow);
    if (sameRow.length === 0) {
      return { colSpan: currentCol, rowSpan: currentRow };
    }
    candidates = sameRow;
    return candidates.reduce((best, cand) =>
      Math.abs(cand.colSpan - targetCol) < Math.abs(best.colSpan - targetCol) ? cand : best,
    );
  }

  if (axis === 's') {
    const sameCol = bounded.filter((s) => s.colSpan === currentCol);
    if (sameCol.length === 0) {
      return { colSpan: currentCol, rowSpan: currentRow };
    }
    candidates = sameCol;
    return candidates.reduce((best, cand) =>
      Math.abs(cand.rowSpan - targetRow) < Math.abs(best.rowSpan - targetRow) ? cand : best,
    );
  }

  return candidates.reduce((best, cand) => {
    const bestDist = (best.colSpan - targetCol) ** 2 + (best.rowSpan - targetRow) ** 2;
    const candDist = (cand.colSpan - targetCol) ** 2 + (cand.rowSpan - targetRow) ** 2;
    return candDist < bestDist ? cand : best;
  });
}

function rectsOverlap(a: GridRect, b: GridRect): boolean {
  return (
    a.colStart < b.colStart + b.colSpan &&
    a.colStart + a.colSpan > b.colStart &&
    a.rowStart < b.rowStart + b.rowSpan &&
    a.rowStart + a.rowSpan > b.rowStart
  );
}

function findFirstOpenSlot(occupied: ReadonlyArray<GridRect>, colSpan: number, rowSpan: number): { colStart: number; rowStart: number } {
  const maxColStart = Math.max(1, GRID_COLUMNS - colSpan + 1);
  for (let row = 1; row <= 200; row++) {
    for (let col = 1; col <= maxColStart; col++) {
      const candidate: GridRect = { colStart: col, rowStart: row, colSpan, rowSpan };
      if (!occupied.some((rect) => rectsOverlap(candidate, rect))) {
        return { colStart: col, rowStart: row };
      }
    }
  }
  return { colStart: 1, rowStart: 1 };
}

/**
 * Normaliza los tamaños al catalogo de 18 opciones y asigna coordenadas 2D validas
 * a cualquier widget que aun no las tenga (p. ej. configuraciones antiguas).
 */
export function ensureWidgetPositions(widgets: ReadonlyArray<AnalyticsWidgetConfig>): PlacedAnalyticsWidget[] {
  const placed: PlacedAnalyticsWidget[] = [];

  for (const w of [...widgets].sort((a, b) => a.order - b.order)) {
    const allowed = getAllowedSizesForChart(w.chartType);
    const normalizedSize = isAllowedWidgetSize(w.colSpan, w.rowSpan, allowed)
      ? { colSpan: w.colSpan, rowSpan: w.rowSpan }
      : snapAllowedWidgetSize(w.colSpan, w.rowSpan, 'se', w.colSpan, w.rowSpan, GRID_COLUMNS, allowed);

    const maxColStart = Math.max(1, GRID_COLUMNS - normalizedSize.colSpan + 1);
    const hasValidPos =
      typeof w.colStart === 'number' &&
      w.colStart >= 1 &&
      typeof w.rowStart === 'number' &&
      w.rowStart >= 1;

    if (hasValidPos) {
      const candidate: GridRect = {
        colStart: Math.min(maxColStart, w.colStart!),
        rowStart: w.rowStart!,
        colSpan: normalizedSize.colSpan,
        rowSpan: normalizedSize.rowSpan,
      };
      if (!placed.some((p) => rectsOverlap(candidate, p))) {
        placed.push({ ...w, ...candidate });
        continue;
      }
    }

    const slot = findFirstOpenSlot(placed, normalizedSize.colSpan, normalizedSize.rowSpan);
    placed.push({
      ...w,
      colStart: slot.colStart,
      rowStart: slot.rowStart,
      colSpan: normalizedSize.colSpan,
      rowSpan: normalizedSize.rowSpan,
    });
  }

  return placed;
}

/**
 * Coloca un widget en una celda exacta (permitiendo columnas vacias a su izquierda
 * o entre widgets) y empuja hacia abajo en cascada cualquier widget solapado.
 */
export function placeAndResolveCollisions(
  widgets: ReadonlyArray<PlacedAnalyticsWidget>,
  activeId: string,
  nextRect: GridRect,
): PlacedAnalyticsWidget[] {
  const maxColStart = Math.max(1, GRID_COLUMNS - nextRect.colSpan + 1);
  const clampedActive: GridRect = {
    colStart: Math.max(1, Math.min(maxColStart, nextRect.colStart)),
    rowStart: Math.max(1, nextRect.rowStart),
    colSpan: nextRect.colSpan,
    rowSpan: nextRect.rowSpan,
  };

  const result: PlacedAnalyticsWidget[] = widgets.map((w) =>
    w.id === activeId ? { ...w, ...clampedActive } : { ...w },
  );

  // Resolucion iterativa en cascada: el widget activo es el ancla y el resto cede hacia abajo.
  const queue: string[] = [activeId];
  const visitedGuard = new Map<string, number>();

  while (queue.length > 0) {
    const blockerId = queue.shift()!;
    const blocker = result.find((w) => w.id === blockerId);
    if (!blocker) continue;

    for (const other of result) {
      if (other.id === blockerId || other.id === activeId) continue;
      if (rectsOverlap(blocker, other)) {
        const nextRow = blocker.rowStart + blocker.rowSpan;
        if (other.rowStart < nextRow) {
          other.rowStart = nextRow;
          const count = (visitedGuard.get(other.id) ?? 0) + 1;
          if (count < 50) {
            visitedGuard.set(other.id, count);
            queue.push(other.id);
          }
        }
      }
    }
  }

  return result;
}
