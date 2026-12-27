import type { AnalyticsWidgetChartType } from '@cadenze/shared';
import type { TranslationDictionary } from '../../core/i18n/translations';
import { WIDGET_SPECS, type WidgetSpec } from './analytics-widget-specs';

export interface WidgetRegistryEntry {
  spec: WidgetSpec;
  label: (t: TranslationDictionary) => string;
}

/**
 * Registro declarativo único de widgets de /analytics (OCP / DRY):
 * centraliza orden de galería, especificación de tamaño y etiqueta i18n.
 */
export const ORDERED_WIDGET_TYPES: ReadonlyArray<AnalyticsWidgetChartType> = [
  'todo',
  'rings',
  'bar',
  'area',
  'heatmap',
  'stacked-bar',
  'kpi',
  'goal-card',
  'habit-card',
  'state-card',
  'group-summary',
  'group-actions',
];

export const WIDGET_REGISTRY: Record<AnalyticsWidgetChartType, WidgetRegistryEntry> = {
  todo: { spec: WIDGET_SPECS.todo, label: (t) => t.analytics.chartTodo },
  rings: { spec: WIDGET_SPECS.rings, label: (t) => t.analytics.chartRings },
  bar: { spec: WIDGET_SPECS.bar, label: (t) => t.analytics.chartBar },
  area: { spec: WIDGET_SPECS.area, label: (t) => t.analytics.chartArea },
  heatmap: { spec: WIDGET_SPECS.heatmap, label: (t) => t.analytics.chartHeatmap },
  'stacked-bar': { spec: WIDGET_SPECS['stacked-bar'], label: (t) => t.analytics.chartStacked },
  kpi: { spec: WIDGET_SPECS.kpi, label: (t) => t.analytics.chartKpi },
  'goal-card': { spec: WIDGET_SPECS['goal-card'], label: (t) => t.analytics.chartGoalCard },
  'habit-card': { spec: WIDGET_SPECS['habit-card'], label: (t) => t.analytics.chartHabitCard },
  'state-card': { spec: WIDGET_SPECS['state-card'], label: (t) => t.analytics.chartStateCard },
  'group-summary': {
    spec: WIDGET_SPECS['group-summary'],
    label: (t) => t.analytics.chartGroupSummary,
  },
  'group-actions': {
    spec: WIDGET_SPECS['group-actions'],
    label: (t) => t.analytics.chartGroupActions,
  },
};

export function getWidgetTypeLabel(
  type: AnalyticsWidgetChartType,
  t: TranslationDictionary,
): string {
  return WIDGET_REGISTRY[type].label(t);
}
