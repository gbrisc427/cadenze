import { z } from 'zod';

export const HabitModalitySchema = z.enum(['BOOLEAN', 'DISCRETE']);
export const HabitRecurrenceSchema = z.enum(['DAILY', 'WEEKLY', 'MONTHLY']);

export const HabitDefinitionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  modality: HabitModalitySchema,
  recurrence: HabitRecurrenceSchema,
  targetThreshold: z.number().positive().default(1),
  unit: z.string().max(24).optional(),
  archived: z.boolean().default(false),
  createdAt: z.string().datetime(),
});

export const HabitDayEntrySchema = z.object({
  day: z.number().int().min(1).max(31),
  completed: z.boolean(),
  value: z.number().nonnegative(),
});

export type HabitDefinition = z.infer<typeof HabitDefinitionSchema>;
export type HabitDayEntry = z.infer<typeof HabitDayEntrySchema>;
