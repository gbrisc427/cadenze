import type { AnalyticsWidgetConfig } from '@cadenze/shared';
import {
  ALLOWED_WIDGET_SIZES,
  ensureWidgetPositions,
  isAllowedWidgetSize,
  placeAndResolveCollisions,
  snapAllowedWidgetSize,
} from './analytics-grid.helper';
import { canResizeAxis, getAllowedSizesForChart } from './analytics-widget-specs';

function makeWidget(partial: Partial<AnalyticsWidgetConfig> & { id: string }): AnalyticsWidgetConfig {
  return {
    id: partial.id,
    title: partial.id,
    chartType: partial.chartType ?? 'kpi',
    entityType: 'overview',
    colSpan: partial.colSpan ?? 2,
    rowSpan: partial.rowSpan ?? 1,
    colStart: partial.colStart,
    rowStart: partial.rowStart,
    timeRange: '30d',
    order: partial.order ?? 0,
    todoItems: partial.todoItems ?? [],
    groupMembers: partial.groupMembers ?? [],
  };
}

describe('analytics-grid.helper', () => {
  it('supports all 36 widget sizes across the 6x6 grid', () => {
    expect(ALLOWED_WIDGET_SIZES.length).toBe(36);
    for (let col = 1; col <= 6; col++) {
      for (let row = 1; row <= 6; row++) {
        expect(isAllowedWidgetSize(col, row)).toBe(true);
      }
    }
    expect(isAllowedWidgetSize(0, 1)).toBe(false);
    expect(isAllowedWidgetSize(7, 1)).toBe(false);
    expect(isAllowedWidgetSize(1, 7)).toBe(false);
  });

  it('locks rowSpan when resizing E axis and locks colSpan when resizing S axis', () => {
    // From 2x1 dragging right edge to 5 cols keeps rowSpan at 1
    expect(snapAllowedWidgetSize(5, 4, 'e', 2, 1, 6)).toEqual({ colSpan: 5, rowSpan: 1 });
    // From 2x2 dragging right edge to 4 cols widens cleanly to 4x2 without changing rows
    expect(snapAllowedWidgetSize(4, 2, 'e', 2, 2, 6)).toEqual({ colSpan: 4, rowSpan: 2 });
    // From 2x1 dragging bottom edge to 3 rows keeps colSpan at 2
    expect(snapAllowedWidgetSize(5, 3, 's', 2, 1, 6)).toEqual({ colSpan: 2, rowSpan: 3 });
    // SE axis snaps to exact valid size within bounds
    expect(snapAllowedWidgetSize(4, 2, 'se', 2, 1, 6)).toEqual({ colSpan: 4, rowSpan: 2 });
  });

  it('allows empty columns when placing a widget and pushes overlapping widgets downward', () => {
    const initial = ensureWidgetPositions([
      makeWidget({ id: 'a', colStart: 1, rowStart: 1, colSpan: 2, rowSpan: 1, order: 0 }),
      makeWidget({ id: 'b', colStart: 5, rowStart: 1, colSpan: 2, rowSpan: 1, order: 1 }),
    ]);

    // Columns 3 and 4 remain empty
    expect(initial.find((w) => w.id === 'a')?.colStart).toBe(1);
    expect(initial.find((w) => w.id === 'b')?.colStart).toBe(5);

    // Move 'a' onto column 5 (overlaps 'b'), pushing 'b' to row 2 while leaving cols 1..4 empty
    const resolved = placeAndResolveCollisions(initial, 'a', {
      colStart: 5,
      rowStart: 1,
      colSpan: 2,
      rowSpan: 1,
    });
    expect(resolved.find((w) => w.id === 'a')).toMatchObject({ colStart: 5, rowStart: 1 });
    expect(resolved.find((w) => w.id === 'b')).toMatchObject({ colStart: 5, rowStart: 2 });
  });

  it('enforces per-widget allowed sizes and resize axes (todo 2x2..2x6, goal-card 2x2..3x2)', () => {
    expect(canResizeAxis('todo', 'e')).toBe(false);
    expect(canResizeAxis('todo', 's')).toBe(true);
    expect(canResizeAxis('todo', 'se')).toBe(false);
    expect(
      snapAllowedWidgetSize(4, 5, 's', 2, 3, 6, getAllowedSizesForChart('todo')),
    ).toEqual({ colSpan: 2, rowSpan: 5 });

    expect(canResizeAxis('goal-card', 'e')).toBe(true);
    expect(canResizeAxis('goal-card', 's')).toBe(false);
    expect(canResizeAxis('goal-card', 'se')).toBe(false);
    expect(
      snapAllowedWidgetSize(6, 4, 'e', 2, 2, 6, getAllowedSizesForChart('goal-card')),
    ).toEqual({ colSpan: 3, rowSpan: 2 });
  });
});
