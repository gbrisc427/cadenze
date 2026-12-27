import {
  pad2,
  type HabitMonthlyBucket,
  type StateMonthlyBucket,
} from '@cadenze/shared';
import type { HabitDateEntryInput } from '../../domain/habit/habitRules';
import type { HabitBucketPort, StateBucketPort } from '../ports';

/** Carga en paralelo todos los buckets mensuales de hábitos existentes. */
export async function loadAllHabitBuckets(
  vaultRoot: string,
  habitBuckets: HabitBucketPort,
): Promise<HabitMonthlyBucket[]> {
  const months = await habitBuckets.listBucketMonths(vaultRoot);
  const loaded = await Promise.all(
    months.map((month) => habitBuckets.readMonthlyBucket(vaultRoot, month)),
  );
  return loaded.filter((bucket): bucket is HabitMonthlyBucket => bucket !== null);
}

/** Aplana buckets mensuales de hábitos a `Map<habitId, Map<YYYY-MM-DD, entry>>`. */
export function indexHabitBucketsByDate(
  buckets: ReadonlyArray<HabitMonthlyBucket>,
): Map<string, Map<string, HabitDateEntryInput>> {
  const entriesByHabitId = new Map<string, Map<string, HabitDateEntryInput>>();
  for (const bucket of buckets) {
    for (const [habitId, record] of Object.entries(bucket.habits)) {
      let map = entriesByHabitId.get(habitId);
      if (!map) {
        map = new Map<string, HabitDateEntryInput>();
        entriesByHabitId.set(habitId, map);
      }
      for (const entry of record.entries) {
        map.set(`${bucket.month}-${pad2(entry.day)}`, {
          completed: entry.completed,
          value: entry.value,
        });
      }
    }
  }
  return entriesByHabitId;
}

/** Carga en paralelo todos los buckets mensuales de estados existentes. */
export async function loadAllStateBuckets(
  vaultRoot: string,
  stateBuckets: StateBucketPort,
): Promise<StateMonthlyBucket[]> {
  const months = await stateBuckets.listBucketMonths(vaultRoot);
  const loaded = await Promise.all(
    months.map((month) => stateBuckets.readMonthlyBucket(vaultRoot, month)),
  );
  return loaded.filter((bucket): bucket is StateMonthlyBucket => bucket !== null);
}
