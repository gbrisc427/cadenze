import { z } from 'zod';
import { BRAND_COLORS, DEFAULT_SECTION_SEPARATOR } from '../brand';

export const LanguageSchema = z.enum(['es', 'en']);
export type Language = z.infer<typeof LanguageSchema>;

export const UserConfigSchema = z.object({
  username: z.string().min(1).max(64),
  language: LanguageSchema.default('es'),
  theme: z.literal('dark').default('dark'),
  accentColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .default(BRAND_COLORS.accentDefault),
  sectionSeparator: z.string().min(1).max(120).default(DEFAULT_SECTION_SEPARATOR),
  onboardingCompleted: z.boolean().default(false),
  updatedAt: z.string().datetime(),
});

export type UserConfig = z.infer<typeof UserConfigSchema>;
