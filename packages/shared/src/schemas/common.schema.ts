import { z } from 'zod';

/** Clave de fecha local ISO `YYYY-MM-DD`. */
export const DateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Clave mensual ISO `YYYY-MM`. */
export const MonthKeySchema = z.string().regex(/^\d{4}-\d{2}$/);
/** Marca horaria 24h `HH:mm`. */
export const TimeMarkerSchema = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/);

/** Rangos temporales básicos compartidos entre hábitos y estados. */
export const TimeRangeBasicSchema = z.enum(['WEEK', 'MONTH', 'YEAR']);
/** Filtro global de visualización incluyendo modo personalizado. */
export const GlobalRangeFilterSchema = z.enum(['WEEK', 'MONTH', 'YEAR', 'CUSTOM']);

/** Tipos de entidad enlazables desde el journal o widgets de grupo. */
export const ReferenceableTypeSchema = z.enum(['habit', 'state', 'goal']);

/** Petición genérica por ID UUID. */
export const EntityIdRequestSchema = z.object({
  id: z.string().uuid(),
});

/** Petición genérica de listado con archivados. */
export const IncludeArchivedRequestSchema = z.object({
  includeArchived: z.boolean().optional(),
});

/** Petición genérica filtrada por una fecha concreta. */
export const DateScopedRequestSchema = z.object({
  date: DateKeySchema,
});

/** Punto genérico de serie temporal diaria que preserva `null` vs `0`. */
export const NullableMetricPointSchema = z.object({
  date: DateKeySchema,
  value: z.number().nullable(),
});
