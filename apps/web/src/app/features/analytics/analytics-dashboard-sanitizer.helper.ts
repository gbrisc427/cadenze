import {
  AnalyticsDashboardConfigSchema,
  type AnalyticsDashboardConfig,
  type AnalyticsWidgetConfig,
} from '@cadenze/shared';

/**
 * Normaliza y valida la configuración del tablero Bento usando `AnalyticsDashboardConfigSchema`
 * antes de persistirla en disco.
 */
export function sanitizeAnalyticsDashboard(
  next: AnalyticsDashboardConfig,
): AnalyticsDashboardConfig {
  const widgets: AnalyticsWidgetConfig[] = next.widgets.map((w, idx) => {
    const clean: AnalyticsWidgetConfig = {
      id: w.id,
      title: w.title.trim().slice(0, 80) || 'Widget',
      chartType: w.chartType,
      entityType: w.entityType,
      colSpan: Math.max(1, Math.min(6, Math.round(w.colSpan))),
      rowSpan: Math.max(1, Math.min(6, Math.round(w.rowSpan))),
      timeRange: w.timeRange,
      order: Math.max(0, Math.round(Number.isFinite(w.order) ? w.order : idx)),
    };
    if (w.description && w.description.trim()) {
      clean.description = w.description.trim().slice(0, 240);
    }
    if (w.entityId) {
      clean.entityId = w.entityId;
    }
    if (typeof w.colStart === 'number' && Number.isFinite(w.colStart)) {
      clean.colStart = Math.max(1, Math.min(6, Math.round(w.colStart)));
    }
    if (typeof w.rowStart === 'number' && Number.isFinite(w.rowStart)) {
      clean.rowStart = Math.max(1, Math.min(50, Math.round(w.rowStart)));
    }
    if (Array.isArray(w.todoItems) && w.todoItems.length > 0) {
      clean.todoItems = w.todoItems.map((item) => ({
        id: item.id,
        text: item.text.trim().slice(0, 160),
        createdAt: item.createdAt,
      }));
    }
    if (Array.isArray(w.groupMembers) && w.groupMembers.length > 0) {
      clean.groupMembers = w.groupMembers.map((m) => ({
        entityType: m.entityType,
        entityId: m.entityId,
      }));
    }
    if (w.kpiMetric) {
      clean.kpiMetric = w.kpiMetric;
    }
    return clean;
  });

  const candidate: AnalyticsDashboardConfig = {
    globalFilter: next.globalFilter,
    widgets,
  };

  const parsed = AnalyticsDashboardConfigSchema.safeParse(candidate);
  return parsed.success ? parsed.data : candidate;
}
