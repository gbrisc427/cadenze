import {
  StateLogDayRequestSchema,
  type StateDayLogsResult,
  type StateLogDayRequest,
  type StateMonthlyBucket,
} from '@cadenze/shared';
import { getTodayDateKey } from '../../../domain/journal/journalDatePolicy';
import {
  assertStateDateNotFuture,
  upsertStateBucketEntry,
} from '../../../domain/state/stateRules';
import type { AppStatePort, GoalStatusSyncPort, StateRepositoryPort } from '../../ports';
import { requireActiveVaultPath } from '../../shared/vaultSession';
import { getStateDayLogs } from './getStateDayLogs';

export async function logStateDay(
  rawRequest: StateLogDayRequest,
  appStatePort: AppStatePort,
  stateRepo: StateRepositoryPort,
  now: Date = new Date(),
  goalStatusSync?: GoalStatusSyncPort,
): Promise<StateDayLogsResult> {
  const request = StateLogDayRequestSchema.parse(rawRequest);
  assertStateDateNotFuture(request.date, getTodayDateKey(now));

  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const states = await stateRepo.readStates(vaultRoot);
  const state = states.find((item) => item.id === request.stateId);
  if (!state) {
    throw new Error(`STATE_NOT_FOUND: ${request.stateId}`);
  }

  const month = request.date.slice(0, 7);
  const day = Number(request.date.slice(8, 10));
  const currentBucket: StateMonthlyBucket = (await stateRepo.readMonthlyBucket(
    vaultRoot,
    month,
  )) ?? { month, states: {} };

  const nextBucket = upsertStateBucketEntry(currentBucket, state, day, request.value);
  await stateRepo.writeMonthlyBucket(vaultRoot, nextBucket);
  if (goalStatusSync) {
    await goalStatusSync.syncForVault(vaultRoot);
  }

  return getStateDayLogs({ date: request.date }, appStatePort, stateRepo);
}
