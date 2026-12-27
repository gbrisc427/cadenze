import { z } from 'zod';
import {
  DateKeySchema,
  DateScopedRequestSchema,
  EntityIdRequestSchema,
  GlobalRangeFilterSchema,
  IncludeArchivedRequestSchema,
  MonthKeySchema,
  NullableMetricPointSchema,
  TimeRangeBasicSchema,
} from './common.schema';

export const StateChartRangeSchema = TimeRangeBasicSchema;
export const StateGlobalChartFilterSchema = GlobalRangeFilterSchema;
export const StateSortModeSchema = z.enum([
  'COVERAGE_DESC',
  'COVERAGE_ASC',
  'AVG_DESC',
  'AVG_ASC',
  'CUSTOM',
]);

export const StateDefinitionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  minScale: z.number(),
  maxScale: z.number(),
  decimalPlaces: z.number().int().min(0).max(4).default(0),
  unit: z.string().max(24).optional(),
  chartRange: StateChartRangeSchema.default('MONTH'),
  archived: z.boolean().default(false),
  createdAt: z.string().datetime(),
});

/**
 * Tratamiento estricto null vs 0:
 * `null` representa omision voluntaria del registro; `0` es un valor real medido.
 */
export const StateDayEntrySchema = z.object({
  day: z.number().int().min(1).max(31),
  value: z.number().nullable(),
});

export const StateMonthlyStatsSchema = z.object({
  recordedDays: z.number().int().nonnegative(),
  average: z.number().nullable(),
  min: z.number().nullable(),
  max: z.number().nullable(),
});

export const StateBucketRecordSchema = z.object({
  entries: z.array(StateDayEntrySchema),
  monthlyStats: StateMonthlyStatsSchema,
});

export const StateMonthlyBucketSchema = z.object({
  month: MonthKeySchema,
  states: z.record(z.string().uuid(), StateBucketRecordSchema),
});

export const StateListRequestSchema = IncludeArchivedRequestSchema;

export const StateCreateRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    minScale: z.number(),
    maxScale: z.number(),
    decimalPlaces: z.number().int().min(0).max(4).default(0),
    unit: z.string().trim().max(24).optional(),
  })
  .refine((val) => val.minScale < val.maxScale, {
    path: ['maxScale'],
    message: 'maxScale must be greater than minScale',
  });

export const StateUpdateRequestSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(100).optional(),
  minScale: z.number().optional(),
  maxScale: z.number().optional(),
  decimalPlaces: z.number().int().min(0).max(4).optional(),
  unit: z.string().trim().max(24).nullable().optional(),
  chartRange: StateChartRangeSchema.optional(),
  archived: z.boolean().optional(),
});

export const StateIdRequestSchema = EntityIdRequestSchema;

export const StateLogDayRequestSchema = z.object({
  stateId: z.string().uuid(),
  date: DateKeySchema,
  value: z.number().nullable(),
});

export const StateDayItemSchema = z.object({
  state: StateDefinitionSchema,
  entry: StateDayEntrySchema.nullable(),
  monthlyStats: StateMonthlyStatsSchema,
});

export const StateDayLogsRequestSchema = DateScopedRequestSchema;

export const StateDayLogsResultSchema = z.object({
  date: DateKeySchema,
  month: MonthKeySchema,
  items: z.array(StateDayItemSchema),
});

export const StateHistoryPointSchema = NullableMetricPointSchema;

export const StateHistoryRequestSchema = z.object({
  stateId: z.string().uuid(),
  months: z.array(MonthKeySchema).optional(),
});

export const StateHistoryResultSchema = z.object({
  state: StateDefinitionSchema,
  points: z.array(StateHistoryPointSchema),
  summary: StateMonthlyStatsSchema,
});

export type StateChartRange = z.infer<typeof StateChartRangeSchema>;
export type StateGlobalChartFilter = z.infer<typeof StateGlobalChartFilterSchema>;
export type StateSortMode = z.infer<typeof StateSortModeSchema>;
export type StateDefinition = z.infer<typeof StateDefinitionSchema>;
export type StateDayEntry = z.infer<typeof StateDayEntrySchema>;
export type StateMonthlyStats = z.infer<typeof StateMonthlyStatsSchema>;
export type StateBucketRecord = z.infer<typeof StateBucketRecordSchema>;
export type StateMonthlyBucket = z.infer<typeof StateMonthlyBucketSchema>;
export type StateListRequest = z.infer<typeof StateListRequestSchema>;
export type StateCreateRequest = z.infer<typeof StateCreateRequestSchema>;
export type StateUpdateRequest = z.infer<typeof StateUpdateRequestSchema>;
export type StateIdRequest = z.infer<typeof StateIdRequestSchema>;
export type StateLogDayRequest = z.infer<typeof StateLogDayRequestSchema>;
export type StateDayItem = z.infer<typeof StateDayItemSchema>;
export type StateDayLogsRequest = z.infer<typeof StateDayLogsRequestSchema>;
export type StateDayLogsResult = z.infer<typeof StateDayLogsResultSchema>;
export type StateHistoryPoint = z.infer<typeof StateHistoryPointSchema>;
export type StateHistoryRequest = z.infer<typeof StateHistoryRequestSchema>;
export type StateHistoryResult = z.infer<typeof StateHistoryResultSchema>;
