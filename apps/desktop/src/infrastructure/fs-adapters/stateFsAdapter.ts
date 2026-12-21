import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import {
  StateDefinitionSchema,
  StateMonthlyBucketSchema,
  type StateDefinition,
  type StateMonthlyBucket,
} from '@cadenze/shared';
import type { StateRepositoryPort } from '../../application/ports';
import { resolveSafeVaultPath } from '../../domain/shared/vaultPathGuard';
import { atomicWriteFile } from './atomicWrite';

const STATES_FILE = '.cadenze/states.json';
const STATE_LOGS_DIR = '.cadenze/state-logs';
const MONTH_FILE_REGEX = /^(\d{4}-\d{2})\.json$/;

export class StateFsAdapter implements StateRepositoryPort {
  async readStates(vaultRoot: string): Promise<StateDefinition[]> {
    const filePath = resolveSafeVaultPath(vaultRoot, STATES_FILE);
    if (!existsSync(filePath)) {
      return [];
    }

    const raw = await readFile(filePath, 'utf8');
    return StateDefinitionSchema.array().parse(JSON.parse(raw));
  }

  async writeStates(vaultRoot: string, states: StateDefinition[]): Promise<void> {
    const validated = StateDefinitionSchema.array().parse(states);
    await atomicWriteFile(vaultRoot, STATES_FILE, `${JSON.stringify(validated, null, 2)}\n`);
  }

  async readMonthlyBucket(vaultRoot: string, month: string): Promise<StateMonthlyBucket | null> {
    const filePath = resolveSafeVaultPath(vaultRoot, `${STATE_LOGS_DIR}/${month}.json`);
    if (!existsSync(filePath)) {
      return null;
    }

    const raw = await readFile(filePath, 'utf8');
    return StateMonthlyBucketSchema.parse(JSON.parse(raw));
  }

  async writeMonthlyBucket(vaultRoot: string, bucket: StateMonthlyBucket): Promise<void> {
    const validated = StateMonthlyBucketSchema.parse(bucket);
    await atomicWriteFile(
      vaultRoot,
      `${STATE_LOGS_DIR}/${validated.month}.json`,
      `${JSON.stringify(validated, null, 2)}\n`,
    );
  }

  async listBucketMonths(vaultRoot: string): Promise<string[]> {
    const dirPath = resolveSafeVaultPath(vaultRoot, STATE_LOGS_DIR);
    if (!existsSync(dirPath)) {
      return [];
    }

    const entries = await readdir(dirPath, { withFileTypes: true });
    const months: string[] = [];
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const match = entry.name.match(MONTH_FILE_REGEX);
      if (match?.[1]) {
        months.push(match[1]);
      }
    }
    return months.sort((a, b) => a.localeCompare(b));
  }

  async purgeStateFromAllBuckets(vaultRoot: string, stateId: string): Promise<void> {
    const months = await this.listBucketMonths(vaultRoot);
    for (const month of months) {
      const bucket = await this.readMonthlyBucket(vaultRoot, month);
      if (!bucket || !(stateId in bucket.states)) continue;

      delete bucket.states[stateId];
      await this.writeMonthlyBucket(vaultRoot, bucket);
    }
  }
}
