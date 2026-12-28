import {
  StateHistoryRequestSchema,
  type StateHistoryPoint,
  type StateHistoryRequest,
  type StateHistoryResult,
} from '@cadenze/shared';
import { computeMonthlyStateStats } from '../../../domain/state/stateRules';
import type { AppStatePort, StateRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

export async function getStateHistory(
  rawRequest: StateHistoryRequest,
  appStatePort: AppStatePort,
  stateRepo: StateRepositoryPort,
): Promise<StateHistoryResult> {
  const request = StateHistoryRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const states = await stateRepo.readStates(vaultRoot);
  const state = states.find((item) => item.id === request.stateId);
  if (!state) {
    throw new Error(`STATE_NOT_FOUND: ${request.stateId}`);
  }

  const months = request.months ?? (await stateRepo.listBucketMonths(vaultRoot));
  const points: StateHistoryPoint[] = [];

  for (const month of [...months].sort((a, b) => a.localeCompare(b))) {
    const bucket = await stateRepo.readMonthlyBucket(vaultRoot, month);
    const entries = bucket?.states[state.id]?.entries ?? [];
    for (const entry of entries) {
      points.push({
        date: `${month}-${String(entry.day).padStart(2, '0')}`,
        value: entry.value,
      });
    }
  }

  points.sort((a, b) => a.date.localeCompare(b.date));
  return {
    state,
    points,
    summary: computeMonthlyStateStats(points, state.decimalPlaces),
  };
}
