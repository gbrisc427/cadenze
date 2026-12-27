import { z } from 'zod';
import {
  DateKeySchema,
  DateScopedRequestSchema,
  EntityIdRequestSchema,
  GlobalRangeFilterSchema,
  IncludeArchivedRequestSchema,
  MonthKeySchema,
  TimeRangeBasicSchema,
} from './common.schema';

export const HabitModalitySchema = z.enum(['BOOLEAN', 'DISCRETE']);
export const HabitRecurrenceSchema = z.enum(['DAILY', 'WEEKLY', 'MONTHLY']);
export const HabitHeatmapRangeSchema = TimeRangeBasicSchema;
export const HabitGlobalHeatmapFilterSchema = GlobalRangeFilterSchema;
export const HabitSortModeSchema = z.enum(['COVERAGE_DESC', 'COVERAGE_ASC', 'CUSTOM']);
export const HabitStreakUnitSchema = z.enum(['d', 'w', 'm']);

export const HabitPeriodProgressSchema = z.object({
  periodKey: z.string(),
  periodStart: DateKeySchema,
  periodEnd: DateKeySchema,
  currentValue: z.number().nonnegative(),
  targetValue: z.number().positive(),
  completed: z.boolean(),
  completedOnDate: DateKeySchema.nullable(),
  streakUnit: HabitStreakUnitSchema,
});

export const HabitDefinitionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  modality: HabitModalitySchema,
  recurrence: HabitRecurrenceSchema,
  targetThreshold: z.number().positive().default(1),
  unit: z.string().max(24).optional(),
  heatmapRange: HabitHeatmapRangeSchema.default('WEEK'),
  archived: z.boolean().default(false),
  createdAt: z.string().datetime(),
});

export const HabitDayEntrySchema = z.object({
  day: z.number().int().min(1).max(31),
  completed: z.boolean(),
  value: z.number().nonnegative(),
});

export const HabitMonthlyStatsSchema = z.object({
  completedDays: z.number().int().nonnegative(),
  totalVolume: z.number().nonnegative(),
  adherenceRate: z.number().min(0).max(100),
  currentStreak: z.number().int().nonnegative(),
  maxStreak: z.number().int().nonnegative(),
});

export const HabitBucketRecordSchema = z.object({
  entries: z.array(HabitDayEntrySchema),
  monthlyStats: HabitMonthlyStatsSchema,
});

export const HabitMonthlyBucketSchema = z.object({
  month: MonthKeySchema,
  habits: z.record(z.string().uuid(), HabitBucketRecordSchema),
});

export const HabitListRequestSchema = IncludeArchivedRequestSchema;

export const HabitCreateRequestSchema = z.object({
  name: z.string().trim().min(1).max(100),
  modality: HabitModalitySchema,
  recurrence: HabitRecurrenceSchema,
  targetThreshold: z.number().positive().default(1),
  unit: z.string().trim().max(24).optional(),
});

export const HabitUpdateRequestSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(100).optional(),
  modality: HabitModalitySchema.optional(),
  recurrence: HabitRecurrenceSchema.optional(),
  targetThreshold: z.number().positive().optional(),
  unit: z.string().trim().max(24).nullable().optional(),
  heatmapRange: HabitHeatmapRangeSchema.optional(),
  archived: z.boolean().optional(),
});

export const HabitIdRequestSchema = EntityIdRequestSchema;

export const HabitLogDayRequestSchema = z.object({
  habitId: z.string().uuid(),
  date: DateKeySchema,
  completed: z.boolean().optional(),
  value: z.number().nonnegative().optional(),
});

export const HabitDayItemSchema = z.object({
  habit: HabitDefinitionSchema,
  entry: HabitDayEntrySchema.nullable(),
  monthlyStats: HabitMonthlyStatsSchema,
  periodProgress: HabitPeriodProgressSchema.optional(),
});

export const HabitDayLogsRequestSchema = DateScopedRequestSchema;

export const HabitDayLogsResultSchema = z.object({
  date: DateKeySchema,
  month: MonthKeySchema,
  items: z.array(HabitDayItemSchema),
});

export const HabitMonthlyStatsRequestSchema = z.object({
  habitId: z.string().uuid(),
  month: MonthKeySchema,
});

export type HabitModality = z.infer<typeof HabitModalitySchema>;
export type HabitRecurrence = z.infer<typeof HabitRecurrenceSchema>;
export type HabitHeatmapRange = z.infer<typeof HabitHeatmapRangeSchema>;
export type HabitGlobalHeatmapFilter = z.infer<typeof HabitGlobalHeatmapFilterSchema>;
export type HabitSortMode = z.infer<typeof HabitSortModeSchema>;
export type HabitStreakUnit = z.infer<typeof HabitStreakUnitSchema>;
export type HabitPeriodProgress = z.infer<typeof HabitPeriodProgressSchema>;
export type HabitDefinition = z.infer<typeof HabitDefinitionSchema>;
export type HabitDayEntry = z.infer<typeof HabitDayEntrySchema>;
export type HabitMonthlyStats = z.infer<typeof HabitMonthlyStatsSchema>;
export type HabitBucketRecord = z.infer<typeof HabitBucketRecordSchema>;
export type HabitMonthlyBucket = z.infer<typeof HabitMonthlyBucketSchema>;
export type HabitListRequest = z.infer<typeof HabitListRequestSchema>;
export type HabitCreateRequest = z.infer<typeof HabitCreateRequestSchema>;
export type HabitUpdateRequest = z.infer<typeof HabitUpdateRequestSchema>;
export type HabitIdRequest = z.infer<typeof HabitIdRequestSchema>;
export type HabitLogDayRequest = z.infer<typeof HabitLogDayRequestSchema>;
export type HabitDayItem = z.infer<typeof HabitDayItemSchema>;
export type HabitDayLogsRequest = z.infer<typeof HabitDayLogsRequestSchema>;
export type HabitDayLogsResult = z.infer<typeof HabitDayLogsResultSchema>;
export type HabitMonthlyStatsRequest = z.infer<typeof HabitMonthlyStatsRequestSchema>;
