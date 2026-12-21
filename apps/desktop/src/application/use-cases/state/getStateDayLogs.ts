import {
  StateDayLogsRequestSchema,
  type StateDayItem,
  type StateDayLogsRequest,
  type StateDayLogsResult,
} from '@cadenze/shared';
import {
  computeMonthlyStateStats,
  emptyStateMonthlyStats,
} from '../../../domain/state/stateRules';
import type { AppStatePort, StateRepositoryPort } from '../../ports';
import { requireActiveVault } from '../journal/helpers';

export async function getStateDayLogs(
  rawRequest: StateDayLogsRequest,
  appStatePort: AppStatePort,
  stateRepo: StateRepositoryPort,
): Promise<StateDayLogsResult> {
  const { date } = StateDayLogsRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const month = date.slice(0, 7);
  const day = Number(date.slice(8, 10));

  const [states, bucket] = await Promise.all([
    stateRepo.readStates(vaultRoot),
    stateRepo.readMonthlyBucket(vaultRoot, month),
  ]);

  const activeStates = states.filter((state) => !state.archived);
  const items: StateDayItem[] = activeStates.map((state) => {
    const entries = bucket?.states[state.id]?.entries ?? [];
    const entry = entries.find((item) => item.day === day) ?? null;
    const monthlyStats =
      entries.length > 0
        ? computeMonthlyStateStats(entries, state.decimalPlaces)
        : emptyStateMonthlyStats();

    return { state, entry, monthlyStats };
  });

  return { date, month, items };
}
