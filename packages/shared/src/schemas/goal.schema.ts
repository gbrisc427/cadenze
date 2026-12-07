import { z } from 'zod';

export const GoalStatusSchema = z.enum(['DRAFT', 'ACTIVE', 'COMPLETED', 'ABANDONED']);
export const GoalComputationTypeSchema = z.enum([
  'MILESTONES',
  'HABIT_ACCUMULATION',
  'STATE_TRACKING',
]);

export const GoalMilestoneSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(120),
  completed: z.boolean().default(false),
});

export const GoalDefinitionSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(120),
  description: z.string().max(500).optional(),
  status: GoalStatusSchema.default('DRAFT'),
  computationType: GoalComputationTypeSchema,
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  milestones: z.array(GoalMilestoneSchema).default([]),
  linkedHabitId: z.string().uuid().optional(),
  linkedStateId: z.string().uuid().optional(),
  targetMetricValue: z.number().optional(),
  createdAt: z.string().datetime(),
});

export type GoalStatus = z.infer<typeof GoalStatusSchema>;
export type GoalComputationType = z.infer<typeof GoalComputationTypeSchema>;
export type GoalMilestone = z.infer<typeof GoalMilestoneSchema>;
export type GoalDefinition = z.infer<typeof GoalDefinitionSchema>;
