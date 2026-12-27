import { signal } from '@angular/core';

const INTERACTIVE_SELECTOR = 'input, button, select, textarea, a, [data-no-drag]';

/**
 * Merges a reordered subset of visible IDs back into the full custom order,
 * preserving the relative positions of items hidden by an active filter.
 */
export function mergeVisibleOrder(
  allActiveIds: ReadonlyArray<string>,
  fullCustomOrder: ReadonlyArray<string>,
  reorderedVisibleIds: ReadonlyArray<string>,
): string[] {
  const activeSet = new Set(allActiveIds);
  const seen = new Set<string>();
  const baseOrder: string[] = [];

  for (const id of fullCustomOrder) {
    if (activeSet.has(id) && !seen.has(id)) {
      baseOrder.push(id);
      seen.add(id);
    }
  }
  for (const id of allActiveIds) {
    if (!seen.has(id)) {
      baseOrder.push(id);
      seen.add(id);
    }
  }

  const visibleSet = new Set(reorderedVisibleIds);
  let visibleCursor = 0;
  return baseOrder.map((id) => {
    if (!visibleSet.has(id)) return id;
    const next = reorderedVisibleIds[visibleCursor];
    visibleCursor += 1;
    return next ?? id;
  });
}

/**
 * Reusable Pointer Events reorder controller (matching `/analytics` feel):
 * - Zero OS screenshot ghost or green `+` cursor
 * - 6px drag threshold so normal clicks never trigger reordering
 * - Live in-place swapping while dragging across `[data-reorder-id]` elements
 */
export class PointerReorderController {
  readonly draggingId = signal<string | null>(null);
  readonly liveOrder = signal<string[] | null>(null);

  private readonly thresholdPx = 6;
  private cleanupFn: (() => void) | null = null;

  start(
    event: PointerEvent,
    id: string,
    currentVisibleIds: ReadonlyArray<string>,
    containerEl: HTMLElement | null | undefined,
    onCommit: (nextVisibleOrder: string[]) => void,
    hooks?: { onDragStart?: () => void; onDragEnd?: (changed: boolean) => void },
  ): void {
    if (event.button !== 0 || !containerEl) return;

    const target = event.target as HTMLElement | null;
    if (target?.closest(INTERACTIVE_SELECTOR)) return;

    this.destroy();

    const startX = event.clientX;
    const startY = event.clientY;
    const initialOrder = [...currentVisibleIds];
    let started = false;
    let prevUserSelect = '';
    let prevCursor = '';

    const onMove = (e: PointerEvent): void => {
      if (!started) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) < this.thresholdPx) {
          return;
        }
        started = true;
        this.draggingId.set(id);
        this.liveOrder.set([...initialOrder]);
        hooks?.onDragStart?.();
        prevUserSelect = document.body.style.userSelect;
        prevCursor = document.body.style.cursor;
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'grabbing';
      }

      const currentOrder = this.liveOrder();
      if (!currentOrder) return;

      const items = containerEl.querySelectorAll<HTMLElement>('[data-reorder-id]');
      let hoveredId: string | null = null;
      for (const el of Array.from(items)) {
        const rect = el.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          hoveredId = el.getAttribute('data-reorder-id');
          break;
        }
      }

      if (!hoveredId || hoveredId === id) return;

      const fromIdx = currentOrder.indexOf(id);
      const toIdx = currentOrder.indexOf(hoveredId);
      if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;

      const nextOrder = [...currentOrder];
      const [moved] = nextOrder.splice(fromIdx, 1);
      nextOrder.splice(toIdx, 0, moved!);
      this.liveOrder.set(nextOrder);
    };

    const finish = (): void => {
      const wasStarted = started;
      const finalOrder = this.liveOrder();

      this.destroy();

      const changed = Boolean(
        wasStarted &&
          finalOrder &&
          finalOrder.some((value, idx) => value !== initialOrder[idx]),
      );

      if (wasStarted) {
        hooks?.onDragEnd?.(changed);
      }

      if (changed && finalOrder) {
        onCommit(finalOrder);
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);

    this.cleanupFn = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (started) {
        document.body.style.userSelect = prevUserSelect;
        document.body.style.cursor = prevCursor;
      }
      this.draggingId.set(null);
      this.liveOrder.set(null);
    };
  }

  destroy(): void {
    const fn = this.cleanupFn;
    this.cleanupFn = null;
    if (fn) {
      fn();
    } else {
      this.draggingId.set(null);
      this.liveOrder.set(null);
    }
  }
}
