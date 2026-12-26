import type { AnalyticsWidgetChartType } from '@cadenze/shared';
import type { ResizeAxis, WidgetSize } from './analytics-grid.helper';

export interface WidgetSpec {
  chartType: AnalyticsWidgetChartType;
  defaultSize: WidgetSize;
  allowedSizes: ReadonlyArray<WidgetSize>;
  usesTimeRange: boolean;
  interactive: boolean;
}

/**
 * Catalogo central de especificaciones para los 10 widgets de /analytics.
 * Cada tipo declara su tamaño inicial, las combinaciones permitidas y si
 * responde al filtro temporal global.
 */
export const WIDGET_SPECS: Record<AnalyticsWidgetChartType, WidgetSpec> = {
  todo: {
    chartType: 'todo',
    defaultSize: { colSpan: 2, rowSpan: 3 },
    allowedSizes: [
      { colSpan: 2, rowSpan: 2 },
      { colSpan: 2, rowSpan: 3 },
      { colSpan: 2, rowSpan: 4 },
      { colSpan: 2, rowSpan: 5 },
      { colSpan: 2, rowSpan: 6 },
    ],
    usesTimeRange: false,
    interactive: true,
  },
  rings: {
    chartType: 'rings',
    defaultSize: { colSpan: 2, rowSpan: 2 },
    allowedSizes: [
      { colSpan: 1, rowSpan: 1 },
      { colSpan: 2, rowSpan: 1 },
      { colSpan: 2, rowSpan: 2 },
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 4, rowSpan: 2 },
    ],
    usesTimeRange: true,
    interactive: false,
  },
  kpi: {
    chartType: 'kpi',
    defaultSize: { colSpan: 1, rowSpan: 1 },
    allowedSizes: [
      { colSpan: 1, rowSpan: 1 },
      { colSpan: 2, rowSpan: 1 },
      { colSpan: 2, rowSpan: 2 },
    ],
    usesTimeRange: true,
    interactive: false,
  },
  bar: {
    chartType: 'bar',
    defaultSize: { colSpan: 2, rowSpan: 2 },
    allowedSizes: [
      { colSpan: 2, rowSpan: 1 },
      { colSpan: 3, rowSpan: 1 },
      { colSpan: 2, rowSpan: 2 },
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 4, rowSpan: 2 },
      { colSpan: 6, rowSpan: 2 },
    ],
    usesTimeRange: true,
    interactive: false,
  },
  heatmap: {
    chartType: 'heatmap',
    defaultSize: { colSpan: 4, rowSpan: 2 },
    allowedSizes: [
      { colSpan: 2, rowSpan: 1 },
      { colSpan: 3, rowSpan: 1 },
      { colSpan: 4, rowSpan: 1 },
      { colSpan: 4, rowSpan: 2 },
      { colSpan: 6, rowSpan: 2 },
      { colSpan: 6, rowSpan: 3 },
    ],
    usesTimeRange: true,
    interactive: false,
  },
  area: {
    chartType: 'area',
    defaultSize: { colSpan: 3, rowSpan: 2 },
    allowedSizes: [
      { colSpan: 2, rowSpan: 2 },
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 4, rowSpan: 2 },
      { colSpan: 6, rowSpan: 2 },
      { colSpan: 4, rowSpan: 3 },
      { colSpan: 6, rowSpan: 3 },
    ],
    usesTimeRange: true,
    interactive: false,
  },
  'stacked-bar': {
    chartType: 'stacked-bar',
    defaultSize: { colSpan: 2, rowSpan: 1 },
    allowedSizes: [
      { colSpan: 2, rowSpan: 1 },
      { colSpan: 3, rowSpan: 1 },
      { colSpan: 2, rowSpan: 2 },
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 4, rowSpan: 2 },
    ],
    usesTimeRange: true,
    interactive: false,
  },
  'goal-card': {
    chartType: 'goal-card',
    defaultSize: { colSpan: 2, rowSpan: 2 },
    allowedSizes: [
      { colSpan: 2, rowSpan: 2 },
      { colSpan: 3, rowSpan: 2 },
    ],
    usesTimeRange: false,
    interactive: true,
  },
  'group-summary': {
    chartType: 'group-summary',
    defaultSize: { colSpan: 2, rowSpan: 2 },
    allowedSizes: [
      { colSpan: 2, rowSpan: 1 },
      { colSpan: 2, rowSpan: 2 },
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 4, rowSpan: 2 },
      { colSpan: 4, rowSpan: 3 },
      { colSpan: 6, rowSpan: 2 },
      { colSpan: 6, rowSpan: 3 },
    ],
    usesTimeRange: false,
    interactive: false,
  },
  'group-actions': {
    chartType: 'group-actions',
    defaultSize: { colSpan: 3, rowSpan: 2 },
    allowedSizes: [
      { colSpan: 2, rowSpan: 2 },
      { colSpan: 3, rowSpan: 2 },
      { colSpan: 4, rowSpan: 2 },
      { colSpan: 3, rowSpan: 3 },
      { colSpan: 4, rowSpan: 3 },
      { colSpan: 6, rowSpan: 2 },
      { colSpan: 6, rowSpan: 3 },
      { colSpan: 6, rowSpan: 4 },
    ],
    usesTimeRange: false,
    interactive: true,
  },
};

export function getWidgetSpec(chartType: AnalyticsWidgetChartType): WidgetSpec {
  return WIDGET_SPECS[chartType] ?? WIDGET_SPECS.bar;
}

export function getAllowedSizesForChart(
  chartType: AnalyticsWidgetChartType,
): ReadonlyArray<WidgetSize> {
  return getWidgetSpec(chartType).allowedSizes;
}

export function getDefaultSizeForChart(chartType: AnalyticsWidgetChartType): WidgetSize {
  return { ...getWidgetSpec(chartType).defaultSize };
}

export function canResizeAxis(
  chartType: AnalyticsWidgetChartType,
  axis: ResizeAxis,
): boolean {
  const sizes = getAllowedSizesForChart(chartType);
  const cols = new Set(sizes.map((s) => s.colSpan));
  const rows = new Set(sizes.map((s) => s.rowSpan));
  if (axis === 'e') return cols.size > 1;
  if (axis === 's') return rows.size > 1;
  return cols.size > 1 && rows.size > 1;
}

export function formatAllowedSizesHint(chartType: AnalyticsWidgetChartType): string {
  return getAllowedSizesForChart(chartType)
    .map((s) => `${s.colSpan}×${s.rowSpan}`)
    .join(', ');
}
