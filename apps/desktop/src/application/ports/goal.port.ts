import type { GoalDefinition } from '@cadenze/shared';

export interface GoalRepositoryPort {
  readGoals(vaultRoot: string): Promise<GoalDefinition[]>;
  writeGoals(vaultRoot: string, goals: GoalDefinition[]): Promise<void>;
}

/**
 * Puerto ligero para disparar la sincronización automática de estados de metas
 * tras mutaciones en hábitos/estados sin acoplar esos módulos a `GoalRepositoryPort`.
 */
export interface GoalStatusSyncPort {
  syncForVault(vaultRoot: string): Promise<void>;
}
