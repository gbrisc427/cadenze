import { z } from 'zod';

export const StateDefinitionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  minScale: z.number(),
  maxScale: z.number(),
  unit: z.string().max(24).optional(),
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

export type StateDefinition = z.infer<typeof StateDefinitionSchema>;
export type StateDayEntry = z.infer<typeof StateDayEntrySchema>;
