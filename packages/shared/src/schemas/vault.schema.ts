import { z } from 'zod';
import { LanguageSchema, UserConfigSchema } from './user-config.schema';

export const AppStateSchema = z.object({
  activeVaultPath: z.string().min(1).nullable(),
});

export const VaultStatusSchema = z.object({
  hasVault: z.boolean(),
  vaultPath: z.string().nullable(),
  isValid: z.boolean(),
  missingPreviousPath: z.string().nullable().optional(),
});

export const VaultCreateRequestSchema = z.object({
  vaultPath: z.string().min(1),
  username: z.string().trim().min(1).max(64).optional(),
  language: LanguageSchema.optional(),
});

export const VaultPathRequestSchema = z.object({
  vaultPath: z.string().min(1),
});

export const VaultSessionResultSchema = z.object({
  status: VaultStatusSchema,
  config: UserConfigSchema,
});

export type AppState = z.infer<typeof AppStateSchema>;
export type VaultStatus = z.infer<typeof VaultStatusSchema>;
export type VaultCreateRequest = z.infer<typeof VaultCreateRequestSchema>;
export type VaultPathRequest = z.infer<typeof VaultPathRequestSchema>;
export type VaultSessionResult = z.infer<typeof VaultSessionResultSchema>;
