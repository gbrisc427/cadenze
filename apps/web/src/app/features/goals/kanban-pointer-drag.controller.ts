import { signal } from '@angular/core';
import type { GoalStatus, GoalWithProgress } from '@cadenze/shared';

const INTERACTIVE_SELECTOR = 'button, input, select, textarea, a, [data-no-drag]';

export interface KanbanPointerDragHooks {
  isValidTransition: (item: GoalWithProgress, nextStatus: GoalStatus) => boolean;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  onMoveToStatus: (goalId: string, nextStatus: GoalStatus) => void;
  onReorderWithinColumn: (status: GoalStatus, draggedId: string, targetId: string) => void;
}

/**
 * Controlador puro de Pointer Events para arrastrar tarjetas entre columnas Kanban
 * y reordenarlas dentro de la misma columna sin usar Drag & Drop nativo del SO.
 */
export class KanbanPointerDragController {
  readonly draggingId = signal<string | null>(null);
  readonly dragOverStatus = signal<GoalStatus | null>(null);
  readonly dragOverGoalId = signal<string | null>(null);

  private readonly thresholdPx = 6;
  private cleanupFn: (() => void) | null = null;

  start(
    event: PointerEvent,
    item: GoalWithProgress,
    boardEl: HTMLElement | null | undefined,
    hooks: KanbanPointerDragHooks,
  ): void {
    const goal = item.goal;
    if (event.button !== 0 || !boardEl) return;

    const target = event.target as HTMLElement | null;
    if (target?.closest(INTERACTIVE_SELECTOR)) return;

    this.destroy();

    const startX = event.clientX;
    const startY = event.clientY;
    let started = false;
    let prevUserSelect = '';
    let prevCursor = '';
    let hoveredStatus: GoalStatus | null = null;
    let hoveredGoalId: string | null = null;

    const onMove = (e: PointerEvent): void => {
      if (!started) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) < this.thresholdPx) {
          return;
        }
        started = true;
        this.draggingId.set(goal.id);
        hooks.onDragStart?.();
        prevUserSelect = document.body.style.userSelect;
        prevCursor = document.body.style.cursor;
        document.body.style.userSelect = 'none';
        document.body.style.cursor = 'grabbing';
      }

      hoveredStatus = null;
      const columns = boardEl.querySelectorAll<HTMLElement>('[data-kanban-column]');
      for (const col of Array.from(columns)) {
        const rect = col.getBoundingClientRect();
        if (
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom
        ) {
          const raw = col.getAttribute('data-kanban-column');
          if (raw === 'ACTIVE' || raw === 'DRAFT' || raw === 'COMPLETED' || raw === 'ABANDONED') {
            hoveredStatus = raw;
          }
          break;
        }
      }
      this.dragOverStatus.set(
        hoveredStatus && hooks.isValidTransition(item, hoveredStatus) ? hoveredStatus : null,
      );

      hoveredGoalId = null;
      if (hoveredStatus === goal.status) {
        const cards = boardEl.querySelectorAll<HTMLElement>(
          `[data-board-goal-status="${goal.status}"]`,
        );
        for (const card of Array.from(cards)) {
          const rect = card.getBoundingClientRect();
          if (
            e.clientX >= rect.left &&
            e.clientX <= rect.right &&
            e.clientY >= rect.top &&
            e.clientY <= rect.bottom
          ) {
            hoveredGoalId = card.getAttribute('data-board-goal-id');
            break;
          }
        }
      }
      this.dragOverGoalId.set(hoveredGoalId && hoveredGoalId !== goal.id ? hoveredGoalId : null);
    };

    const finish = (): void => {
      const wasStarted = started;
      const dropStatus = hoveredStatus;
      const dropGoalId = hoveredGoalId;

      if (started) {
        document.body.style.userSelect = prevUserSelect;
        document.body.style.cursor = prevCursor;
      }
      this.destroy();

      if (!wasStarted) return;
      hooks.onDragEnd?.();

      if (dropStatus && hooks.isValidTransition(item, dropStatus)) {
        hooks.onMoveToStatus(goal.id, dropStatus);
        return;
      }

      if (dropStatus === goal.status && dropGoalId && dropGoalId !== goal.id) {
        hooks.onReorderWithinColumn(goal.status, goal.id, dropGoalId);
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
      this.dragOverStatus.set(null);
      this.dragOverGoalId.set(null);
    };
  }

  destroy(): void {
    const fn = this.cleanupFn;
    this.cleanupFn = null;
    if (fn) {
      fn();
    } else {
      this.draggingId.set(null);
      this.dragOverStatus.set(null);
      this.dragOverGoalId.set(null);
    }
  }
}
