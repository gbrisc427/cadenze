import { z } from 'zod';
import { DateKeySchema } from './journal.schema';

export const GoalStatusSchema = z.enum(['DRAFT', 'ACTIVE', 'COMPLETED', 'ABANDONED']);
export const GoalRecurrenceSchema = z.enum(['NONE', 'WEEKLY', 'MONTHLY']);
export const GoalComputationTypeSchema = z.enum([
  'MILESTONES',
  'HABIT_ACCUMULATION',
  'STATE_TRACKING',
]);
export const GoalTargetDirectionSchema = z.enum(['AT_LEAST', 'AT_MOST']);
export const GoalSortModeSchema = z.enum([
  'PROGRESS_DESC',
  'PROGRESS_ASC',
  'DEADLINE_ASC',
  'CUSTOM',
]);

export const GoalPeriodProgressSchema = z.object({
  periodKey: z.string().min(1),
  periodStart: DateKeySchema,
  periodEnd: DateKeySchema,
  completed: z.boolean(),
  currentStreak: z.number().int().nonnegative(),
  completedPeriods: z.number().int().nonnegative(),
});

export const GoalMilestoneSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(120),
  completed: z.boolean().default(false),
});

export const GoalMilestoneInputSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(120),
  completed: z.boolean().default(false),
});

export const GoalDefinitionSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string().min(1).max(120),
    description: z.string().max(500).optional(),
    status: GoalStatusSchema.default('DRAFT'),
    recurrence: GoalRecurrenceSchema.default('NONE'),
    computationType: GoalComputationTypeSchema,
    startDate: DateKeySchema,
    deadline: DateKeySchema.optional(),
    milestones: z.array(GoalMilestoneSchema).default([]),
    milestonePeriodCompletions: z.record(z.string(), z.array(z.string().uuid())).default({}),
    linkedHabitId: z.string().uuid().optional(),
    linkedStateId: z.string().uuid().optional(),
    targetMetricValue: z.number().optional(),
    targetDirection: GoalTargetDirectionSchema.default('AT_LEAST'),
    createdAt: z.string().datetime(),
  })
  .superRefine((val, ctx) => {
    if (val.recurrence === 'NONE' && !val.deadline) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['deadline'],
        message: 'Deadline is required for non-recurring goals',
      });
    }
  });

export const GoalWithProgressSchema = z.object({
  goal: GoalDefinitionSchema,
  overallProgress: z.number().min(0).max(100),
  currentMetricValue: z.number().nullable(),
  targetMetricValue: z.number().nullable(),
  completedMilestones: z.number().int().nonnegative(),
  totalMilestones: z.number().int().nonnegative(),
  linkedEntityName: z.string().nullable().default(null),
  linkedEntityUnit: z.string().nullable().default(null),
  periodProgress: GoalPeriodProgressSchema.optional(),
});

export const GoalListRequestSchema = z
  .object({
    status: GoalStatusSchema.optional(),
  })
  .optional();

export const GoalCreateRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
    status: z.enum(['DRAFT', 'ACTIVE']).default('ACTIVE'),
    recurrence: GoalRecurrenceSchema.default('NONE'),
    computationType: GoalComputationTypeSchema,
    startDate: DateKeySchema.optional(),
    deadline: DateKeySchema.optional(),
    milestones: z.array(GoalMilestoneInputSchema).default([]),
    linkedHabitId: z.string().uuid().optional(),
    linkedStateId: z.string().uuid().optional(),
    targetMetricValue: z.number().finite().optional(),
    targetDirection: GoalTargetDirectionSchema.default('AT_LEAST'),
  })
  .superRefine((val, ctx) => {
    if (val.recurrence === 'NONE' && !val.deadline) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['deadline'],
        message: 'Deadline is required for non-recurring goals',
      });
    }
  });

export const GoalUpdateRequestSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  recurrence: GoalRecurrenceSchema.optional(),
  computationType: GoalComputationTypeSchema.optional(),
  startDate: DateKeySchema.optional(),
  deadline: DateKeySchema.nullable().optional(),
  milestones: z.array(GoalMilestoneInputSchema).optional(),
  linkedHabitId: z.string().uuid().nullable().optional(),
  linkedStateId: z.string().uuid().nullable().optional(),
  targetMetricValue: z.number().finite().nullable().optional(),
  targetDirection: GoalTargetDirectionSchema.optional(),
});

export const GoalTransitionStatusRequestSchema = z.object({
  id: z.string().uuid(),
  nextStatus: GoalStatusSchema,
});

export const GoalToggleMilestoneRequestSchema = z.object({
  goalId: z.string().uuid(),
  milestoneId: z.string().uuid(),
  completed: z.boolean().optional(),
});

export const GoalIdRequestSchema = z.object({
  id: z.string().uuid(),
});

export type GoalStatus = z.infer<typeof GoalStatusSchema>;
export type GoalRecurrence = z.infer<typeof GoalRecurrenceSchema>;
export type GoalPeriodProgress = z.infer<typeof GoalPeriodProgressSchema>;
export type GoalComputationType = z.infer<typeof GoalComputationTypeSchema>;
export type GoalTargetDirection = z.infer<typeof GoalTargetDirectionSchema>;
export type GoalSortMode = z.infer<typeof GoalSortModeSchema>;
export type GoalMilestone = z.infer<typeof GoalMilestoneSchema>;
export type GoalMilestoneInput = z.infer<typeof GoalMilestoneInputSchema>;
export type GoalDefinition = z.infer<typeof GoalDefinitionSchema>;
export type GoalWithProgress = z.infer<typeof GoalWithProgressSchema>;
export type GoalListRequest = z.infer<typeof GoalListRequestSchema>;
export type GoalCreateRequest = z.infer<typeof GoalCreateRequestSchema>;
export type GoalUpdateRequest = z.infer<typeof GoalUpdateRequestSchema>;
export type GoalTransitionStatusRequest = z.infer<typeof GoalTransitionStatusRequestSchema>;
export type GoalToggleMilestoneRequest = z.infer<typeof GoalToggleMilestoneRequestSchema>;
export type GoalIdRequest = z.infer<typeof GoalIdRequestSchema>;
