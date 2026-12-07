import { z } from 'zod';

export const DateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const TimeMarkerSchema = z.string().regex(/^\d{2}:\d{2}$/);

export const JournalSectionMetaSchema = z.object({
  id: z.string().uuid(),
  time: TimeMarkerSchema,
  tags: z.array(z.string()),
  linkedHabitIds: z.array(z.string().uuid()),
  linkedStateIds: z.array(z.string().uuid()),
  linkedGoalIds: z.array(z.string().uuid()),
  charCount: z.number().int().nonnegative(),
});

export const JournalDayPayloadSchema = z.object({
  date: DateKeySchema,
  rawMarkdown: z.string().max(2 * 1024 * 1024),
  updatedAt: z.string().datetime(),
});

export type JournalSectionMeta = z.infer<typeof JournalSectionMetaSchema>;
export type JournalDayPayload = z.infer<typeof JournalDayPayloadSchema>;
