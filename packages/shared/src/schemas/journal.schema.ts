import { z } from 'zod';

/** Limite estricto de 2 MiB en bytes UTF-8 por entrada diaria (RNF-04). */
export const MAX_JOURNAL_BYTES = 2 * 1024 * 1024;

export const DateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const MonthKeySchema = z.string().regex(/^\d{4}-\d{2}$/);
export const TimeMarkerSchema = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/);

export const JournalSectionMetaSchema = z.object({
  id: z.string().uuid(),
  index: z.number().int().nonnegative(),
  time: TimeMarkerSchema,
  title: z.string(),
  tags: z.array(z.string()),
  linkedHabitIds: z.array(z.string().uuid()),
  linkedStateIds: z.array(z.string().uuid()),
  linkedGoalIds: z.array(z.string().uuid()),
  charCount: z.number().int().nonnegative(),
});

export const JournalDayPayloadSchema = z.object({
  date: DateKeySchema,
  rawMarkdown: z.string(),
  updatedAt: z.string().datetime(),
});

export const JournalDayResultSchema = z.object({
  date: DateKeySchema,
  rawMarkdown: z.string(),
  sections: z.array(JournalSectionMetaSchema),
  exists: z.boolean(),
  wasRefactored: z.boolean(),
  updatedAt: z.string().datetime().nullable(),
});

export const JournalDayIndexEntrySchema = z.object({
  updatedAt: z.string().datetime(),
  sections: z.array(JournalSectionMetaSchema),
});

export const JournalMonthlyIndexSchema = z.object({
  month: MonthKeySchema,
  days: z.record(DateKeySchema, JournalDayIndexEntrySchema),
});

export const JournalDateRequestSchema = z.object({
  date: DateKeySchema,
});

export const JournalSaveRequestSchema = z.object({
  date: DateKeySchema,
  rawMarkdown: z.string(),
  allowPastEdit: z.boolean().optional(),
});

export const JournalAddSectionRequestSchema = z.object({
  date: DateKeySchema,
  rawMarkdown: z.string().optional(),
  time: TimeMarkerSchema.optional(),
  allowPastEdit: z.boolean().optional(),
});

export const JournalDeleteSectionRequestSchema = z.object({
  date: DateKeySchema,
  sectionIndex: z.number().int().nonnegative(),
  allowPastEdit: z.boolean().optional(),
});

export const JournalSearchModeSchema = z.enum(['all', 'heading', 'tag', 'text']);
export const JournalSearchMatchTypeSchema = z.enum(['heading', 'tag', 'text']);

export const JournalSearchRequestSchema = z.object({
  query: z.string(),
  mode: JournalSearchModeSchema.default('all'),
});

export const JournalSearchHitSchema = z.object({
  date: DateKeySchema,
  sectionIndex: z.number().int().nonnegative(),
  time: TimeMarkerSchema,
  title: z.string(),
  snippet: z.string(),
  matchedBy: z.array(JournalSearchMatchTypeSchema),
  tags: z.array(z.string()),
});

export const JournalExportRangeSchema = z.enum(['week', 'month', 'year', 'all']);

export const JournalExportMdRequestSchema = z.object({
  date: DateKeySchema,
});

export const JournalExportZipRequestSchema = z.object({
  range: JournalExportRangeSchema,
  referenceDate: DateKeySchema.optional(),
});

export const JournalExportResultSchema = z.object({
  canceled: z.boolean(),
  outputPath: z.string().nullable(),
  exportedFiles: z.number().int().nonnegative(),
});

export const ReferenceableTypeSchema = z.enum(['habit', 'state', 'goal']);

export const ReferenceableEntitySchema = z.object({
  id: z.string().uuid(),
  type: ReferenceableTypeSchema,
  name: z.string().min(1),
});

export type JournalSectionMeta = z.infer<typeof JournalSectionMetaSchema>;
export type JournalDayPayload = z.infer<typeof JournalDayPayloadSchema>;
export type JournalDayResult = z.infer<typeof JournalDayResultSchema>;
export type JournalDayIndexEntry = z.infer<typeof JournalDayIndexEntrySchema>;
export type JournalMonthlyIndex = z.infer<typeof JournalMonthlyIndexSchema>;
export type JournalDateRequest = z.infer<typeof JournalDateRequestSchema>;
export type JournalSaveRequest = z.infer<typeof JournalSaveRequestSchema>;
export type JournalAddSectionRequest = z.infer<typeof JournalAddSectionRequestSchema>;
export type JournalDeleteSectionRequest = z.infer<typeof JournalDeleteSectionRequestSchema>;
export type JournalSearchMode = z.infer<typeof JournalSearchModeSchema>;
export type JournalSearchMatchType = z.infer<typeof JournalSearchMatchTypeSchema>;
export type JournalSearchRequest = z.infer<typeof JournalSearchRequestSchema>;
export type JournalSearchHit = z.infer<typeof JournalSearchHitSchema>;
export type JournalExportRange = z.infer<typeof JournalExportRangeSchema>;
export type JournalExportMdRequest = z.infer<typeof JournalExportMdRequestSchema>;
export type JournalExportZipRequest = z.infer<typeof JournalExportZipRequestSchema>;
export type JournalExportResult = z.infer<typeof JournalExportResultSchema>;
export type ReferenceableType = z.infer<typeof ReferenceableTypeSchema>;
export type ReferenceableEntity = z.infer<typeof ReferenceableEntitySchema>;
