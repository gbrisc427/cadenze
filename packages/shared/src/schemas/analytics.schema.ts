import { z } from 'zod';
import { GoalStatusSchema } from './goal.schema';
import { HabitDefinitionSchema } from './habit.schema';
import { DateKeySchema, MonthKeySchema } from './journal.schema';
import { StateDefinitionSchema, StateMonthlyStatsSchema } from './state.schema';

export const AnalyticsTimeRangeSchema = z.enum([
  '1d',
  '7d',
  '30d',
  '90d',
  '180d',
  '365d',
  'all',
]);

export const AnalyticsGlobalFilterSchema = z.enum([
  '1d',
  '7d',
  '30d',
  '90d',
  '180d',
  '365d',
  'all',
  'custom',
]);

export const AnalyticsWidgetChartTypeSchema = z.enum([
  'rings',
  'bar',
  'area',
  'heatmap',
  'stacked-bar',
  'kpi',
  'todo',
  'goal-card',
  'habit-card',
  'state-card',
  'group-summary',
  'group-actions',
]);

export const AnalyticsKpiMetricSchema = z.enum([
  'completed_days',
  'current_streak',
  'max_streak',
  'consistency_rate',
  'total_volume',
  'state_average',
  'state_min',
  'state_max',
  'state_coverage',
  'goal_progress',
  'goal_days_left',
  'goals_avg_progress',
]);

export const TodoChecklistItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(160),
  createdAt: z.string().datetime(),
});

export const AnalyticsGroupMemberSchema = z.object({
  entityType: z.enum(['habit', 'state', 'goal']),
  entityId: z.string().uuid(),
});

export const AnalyticsWidgetEntityTypeSchema = z.enum([
  'overview',
  'habit',
  'state',
  'goal',
]);

export const AnalyticsWidgetConfigSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(240).optional(),
  chartType: AnalyticsWidgetChartTypeSchema,
  entityType: AnalyticsWidgetEntityTypeSchema.default('overview'),
  entityId: z.string().uuid().optional(),
  colSpan: z.number().int().min(1).max(6).default(2),
  rowSpan: z.number().int().min(1).max(6).default(1),
  colStart: z.number().int().min(1).max(6).optional(),
  rowStart: z.number().int().min(1).max(50).optional(),
  timeRange: AnalyticsTimeRangeSchema.default('30d'),
  order: z.number().int().nonnegative().default(0),
  todoItems: z.array(TodoChecklistItemSchema).optional(),
  groupMembers: z.array(AnalyticsGroupMemberSchema).optional(),
  kpiMetric: AnalyticsKpiMetricSchema.optional(),
});

export const AnalyticsDashboardConfigSchema = z.object({
  globalFilter: AnalyticsGlobalFilterSchema.default('30d'),
  widgets: z.array(AnalyticsWidgetConfigSchema).default([]),
});

export const HeatmapCellSchema = z.object({
  date: DateKeySchema,
  completed: z.boolean(),
  value: z.number().nonnegative(),
  level: z.number().int().min(0).max(4),
});

export const HabitAnalyticsSummarySchema = z.object({
  habit: HabitDefinitionSchema,
  currentStreak: z.number().int().nonnegative(),
  maxStreak: z.number().int().nonnegative(),
  totalCompletedDays: z.number().int().nonnegative(),
  consistencyRate: z.number().min(0).max(100),
  monthlyHeatmap: z.array(HeatmapCellSchema),
  annualHeatmap: z.array(HeatmapCellSchema),
  allEntries: z.array(HeatmapCellSchema).default([]),
});

export const StateAnalyticsPointSchema = z.object({
  date: DateKeySchema,
  value: z.number().nullable(),
});

export const LinkedGoalSummarySchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  status: GoalStatusSchema,
  overallProgress: z.number().min(0).max(100),
});

export const StateAnalyticsSeriesSchema = z.object({
  state: StateDefinitionSchema,
  points: z.array(StateAnalyticsPointSchema),
  overallStats: StateMonthlyStatsSchema,
  linkedGoals: z.array(LinkedGoalSummarySchema),
});

export const GoalsAnalyticsSummarySchema = z.object({
  total: z.number().int().nonnegative(),
  draft: z.number().int().nonnegative(),
  active: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative(),
  abandoned: z.number().int().nonnegative(),
  averageActiveProgress: z.number().min(0).max(100),
});

export const AnalyticsOverviewRequestSchema = z
  .object({
    year: z.number().int().min(2000).max(2100).optional(),
    month: MonthKeySchema.optional(),
  })
  .optional();

export const AnalyticsOverviewResultSchema = z.object({
  year: z.number().int(),
  month: MonthKeySchema,
  habits: z.array(HabitAnalyticsSummarySchema),
  states: z.array(StateAnalyticsSeriesSchema),
  goalsSummary: GoalsAnalyticsSummarySchema,
});

export const GraphNodeTypeSchema = z.enum(['habit', 'state', 'goal', 'journal', 'tag']);
export const GraphEdgeKindSchema = z.enum(['goal_link', 'reference', 'tag']);

export const GraphNodeSchema = z.object({
  id: z.string(),
  entityId: z.string(),
  type: GraphNodeTypeSchema,
  label: z.string(),
  subtitle: z.string().optional(),
  archived: z.boolean().optional(),
  status: GoalStatusSchema.optional(),
});

export const GraphEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  kind: GraphEdgeKindSchema,
});

export const RelationshipGraphResultSchema = z.object({
  nodes: z.array(GraphNodeSchema),
  edges: z.array(GraphEdgeSchema),
});

export type AnalyticsTimeRange = z.infer<typeof AnalyticsTimeRangeSchema>;
export type AnalyticsGlobalFilter = z.infer<typeof AnalyticsGlobalFilterSchema>;
export type AnalyticsWidgetChartType = z.infer<typeof AnalyticsWidgetChartTypeSchema>;
export type AnalyticsKpiMetric = z.infer<typeof AnalyticsKpiMetricSchema>;
export type AnalyticsWidgetEntityType = z.infer<typeof AnalyticsWidgetEntityTypeSchema>;
export type AnalyticsWidgetConfig = z.infer<typeof AnalyticsWidgetConfigSchema>;
export type TodoChecklistItem = z.infer<typeof TodoChecklistItemSchema>;
export type AnalyticsGroupMember = z.infer<typeof AnalyticsGroupMemberSchema>;
export type AnalyticsDashboardConfig = z.infer<typeof AnalyticsDashboardConfigSchema>;
export type HeatmapCell = z.infer<typeof HeatmapCellSchema>;
export type HabitAnalyticsSummary = z.infer<typeof HabitAnalyticsSummarySchema>;
export type StateAnalyticsPoint = z.infer<typeof StateAnalyticsPointSchema>;
export type LinkedGoalSummary = z.infer<typeof LinkedGoalSummarySchema>;
export type StateAnalyticsSeries = z.infer<typeof StateAnalyticsSeriesSchema>;
export type GoalsAnalyticsSummary = z.infer<typeof GoalsAnalyticsSummarySchema>;
export type AnalyticsOverviewRequest = z.infer<typeof AnalyticsOverviewRequestSchema>;
export type AnalyticsOverviewResult = z.infer<typeof AnalyticsOverviewResultSchema>;
export type GraphNodeType = z.infer<typeof GraphNodeTypeSchema>;
export type GraphEdgeKind = z.infer<typeof GraphEdgeKindSchema>;
export type GraphNode = z.infer<typeof GraphNodeSchema>;
export type GraphEdge = z.infer<typeof GraphEdgeSchema>;
export type RelationshipGraphResult = z.infer<typeof RelationshipGraphResultSchema>;

export const DEFAULT_ANALYTICS_DASHBOARD_CONFIG: AnalyticsDashboardConfig = {
  globalFilter: '30d',
  widgets: [
    {
      id: 'default-rings',
      title: 'Pulso',
      chartType: 'rings',
      entityType: 'overview',
      colStart: 1,
      rowStart: 1,
      colSpan: 2,
      rowSpan: 1,
      timeRange: '30d',
      order: 0,
    },
    {
      id: 'default-bars',
      title: 'Actividad',
      chartType: 'bar',
      entityType: 'habit',
      colStart: 3,
      rowStart: 1,
      colSpan: 2,
      rowSpan: 1,
      timeRange: '30d',
      order: 1,
    },
    {
      id: 'default-goals',
      title: 'Metas',
      chartType: 'stacked-bar',
      entityType: 'goal',
      colStart: 5,
      rowStart: 1,
      colSpan: 2,
      rowSpan: 1,
      timeRange: 'all',
      order: 2,
    },
    {
      id: 'default-heatmap',
      title: 'Heatmap',
      chartType: 'heatmap',
      entityType: 'habit',
      colStart: 1,
      rowStart: 2,
      colSpan: 4,
      rowSpan: 1,
      timeRange: '365d',
      order: 3,
    },
    {
      id: 'default-area',
      title: 'Evolución',
      chartType: 'area',
      entityType: 'state',
      colStart: 5,
      rowStart: 2,
      colSpan: 2,
      rowSpan: 2,
      timeRange: '30d',
      order: 4,
    },
  ],
};
