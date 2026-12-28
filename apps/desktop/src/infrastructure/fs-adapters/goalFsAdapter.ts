import { z } from 'zod';
import { GoalDefinitionSchema, type GoalDefinition } from '@cadenze/shared';
import type { GoalRepositoryPort } from '../../application/ports';
import { VAULT_PATHS } from '../../domain/shared/vaultLayout';
import { readValidatedVaultJson, writeValidatedVaultJson } from './jsonFileStore';

const GoalCatalogSchema = z.array(GoalDefinitionSchema);

export class GoalFsAdapter implements GoalRepositoryPort {
  async readGoals(vaultRoot: string): Promise<GoalDefinition[]> {
    return readValidatedVaultJson(vaultRoot, VAULT_PATHS.GOALS, GoalCatalogSchema, []);
  }

  async writeGoals(vaultRoot: string, goals: GoalDefinition[]): Promise<void> {
    await writeValidatedVaultJson(vaultRoot, VAULT_PATHS.GOALS, GoalCatalogSchema, goals);
  }
}
