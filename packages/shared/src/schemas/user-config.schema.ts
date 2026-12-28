import { z } from 'zod';
import { BRAND_COLORS, DEFAULT_SECTION_SEPARATOR } from '../brand';
import {
  AnalyticsDashboardConfigSchema,
  DEFAULT_ANALYTICS_DASHBOARD_CONFIG,
} from './analytics.schema';
import { GoalSortModeSchema } from './goal.schema';
import { HabitGlobalHeatmapFilterSchema, HabitSortModeSchema } from './habit.schema';
import { StateGlobalChartFilterSchema, StateSortModeSchema } from './state.schema';

export const LanguageSchema = z.enum(['es', 'en']);
export type Language = z.infer<typeof LanguageSchema>;

export const JournalFontSchema = z.enum(['sans', 'mono']);
export type JournalFont = z.infer<typeof JournalFontSchema>;

export const SurfaceStyleSchema = z.enum(['glass', 'solid']);
export type SurfaceStyle = z.infer<typeof SurfaceStyleSchema>;

export const GlassIntensitySchema = z.number().int().min(0).max(100);
export const DEFAULT_GLASS_INTENSITY = 70;

export const SoundVolumeSchema = z.number().int().min(0).max(100);
export const DEFAULT_SOUND_VOLUME = 65;

export const AccentColorSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/);

export const UserConfigSchema = z.object({
  username: z.string().trim().min(1).max(64),
  language: LanguageSchema.default('es'),
  theme: z.literal('dark').default('dark'),
  surfaceStyle: SurfaceStyleSchema.default('glass'),
  glassIntensity: GlassIntensitySchema.default(DEFAULT_GLASS_INTENSITY),
  accentColor: AccentColorSchema.default(BRAND_COLORS.accentDefault),
  sectionSeparator: z.string().min(1).max(120).default(DEFAULT_SECTION_SEPARATOR),
  journalFont: JournalFontSchema.default('sans'),
  soundEffectsEnabled: z.boolean().default(true),
  soundVolume: SoundVolumeSchema.default(DEFAULT_SOUND_VOLUME),
  onboardingCompleted: z.boolean().default(false),
  analyticsDashboard: AnalyticsDashboardConfigSchema.default(DEFAULT_ANALYTICS_DASHBOARD_CONFIG),
  habitsHeatmapFilter: HabitGlobalHeatmapFilterSchema.default('WEEK'),
  habitsSortMode: HabitSortModeSchema.default('CUSTOM'),
  habitsCustomOrder: z.array(z.string().uuid()).default([]),
  statesChartFilter: StateGlobalChartFilterSchema.default('MONTH'),
  statesSortMode: StateSortModeSchema.default('CUSTOM'),
  statesCustomOrder: z.array(z.string().uuid()).default([]),
  goalsSortMode: GoalSortModeSchema.default('CUSTOM'),
  goalsCustomOrder: z.array(z.string().uuid()).default([]),
  updatedAt: z.string().datetime(),
});

export const UserConfigUpdateSchema = z.object({
  username: z.string().trim().min(1).max(64).optional(),
  language: LanguageSchema.optional(),
  surfaceStyle: SurfaceStyleSchema.optional(),
  glassIntensity: GlassIntensitySchema.optional(),
  accentColor: AccentColorSchema.optional(),
  sectionSeparator: z.string().min(1).max(120).optional(),
  journalFont: JournalFontSchema.optional(),
  soundEffectsEnabled: z.boolean().optional(),
  soundVolume: SoundVolumeSchema.optional(),
  analyticsDashboard: AnalyticsDashboardConfigSchema.optional(),
  habitsHeatmapFilter: HabitGlobalHeatmapFilterSchema.optional(),
  habitsSortMode: HabitSortModeSchema.optional(),
  habitsCustomOrder: z.array(z.string().uuid()).optional(),
  statesChartFilter: StateGlobalChartFilterSchema.optional(),
  statesSortMode: StateSortModeSchema.optional(),
  statesCustomOrder: z.array(z.string().uuid()).optional(),
  goalsSortMode: GoalSortModeSchema.optional(),
  goalsCustomOrder: z.array(z.string().uuid()).optional(),
});

export type UserConfig = z.infer<typeof UserConfigSchema>;
export type UserConfigUpdate = z.infer<typeof UserConfigUpdateSchema>;

/**
 * Construye una configuracion inicial valida aplicando defaults de marca CADENZE.
 */
export function createDefaultUserConfig(
  overrides: Partial<
    Pick<
      UserConfig,
      'username'
      | 'language'
      | 'surfaceStyle'
      | 'glassIntensity'
      | 'accentColor'
      | 'sectionSeparator'
      | 'journalFont'
      | 'soundEffectsEnabled'
      | 'soundVolume'
      | 'onboardingCompleted'
    >
  > = {},
  now: Date = new Date(),
): UserConfig {
  return UserConfigSchema.parse({
    username: overrides.username?.trim() || 'User',
    language: overrides.language ?? 'es',
    theme: 'dark',
    surfaceStyle: overrides.surfaceStyle ?? 'glass',
    glassIntensity:
      overrides.glassIntensity ??
      (overrides.surfaceStyle === 'solid' ? 0 : DEFAULT_GLASS_INTENSITY),
    accentColor: overrides.accentColor ?? BRAND_COLORS.accentDefault,
    sectionSeparator: overrides.sectionSeparator ?? DEFAULT_SECTION_SEPARATOR,
    journalFont: overrides.journalFont ?? 'sans',
    soundEffectsEnabled: overrides.soundEffectsEnabled ?? true,
    soundVolume: overrides.soundVolume ?? DEFAULT_SOUND_VOLUME,
    onboardingCompleted: overrides.onboardingCompleted ?? false,
    updatedAt: now.toISOString(),
  });
}
