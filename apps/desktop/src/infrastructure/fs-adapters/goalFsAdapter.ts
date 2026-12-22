import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { GoalDefinitionSchema, type GoalDefinition } from '@cadenze/shared';
import type { GoalRepositoryPort } from '../../application/ports';
import { resolveSafeVaultPath } from '../../domain/shared/vaultPathGuard';
import { atomicWriteFile } from './atomicWrite';

const GOALS_FILE = '.cadenze/goals.json';

export class GoalFsAdapter implements GoalRepositoryPort {
  async readGoals(vaultRoot: string): Promise<GoalDefinition[]> {
    const filePath = resolveSafeVaultPath(vaultRoot, GOALS_FILE);
    if (!existsSync(filePath)) {
      return [];
    }

    const raw = await readFile(filePath, 'utf8');
    return GoalDefinitionSchema.array().parse(JSON.parse(raw));
  }

  async writeGoals(vaultRoot: string, goals: GoalDefinition[]): Promise<void> {
    const validated = GoalDefinitionSchema.array().parse(goals);
    await atomicWriteFile(vaultRoot, GOALS_FILE, `${JSON.stringify(validated, null, 2)}\n`);
  }
}
