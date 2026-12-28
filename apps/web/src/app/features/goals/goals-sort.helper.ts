import type { GoalSortMode, GoalWithProgress } from '@cadenze/shared';

function effectiveGoalDeadline(item: GoalWithProgress): string {
  return item.goal.deadline ?? item.periodProgress?.periodEnd ?? '9999-12-31';
}

/**
 * Sorts goal items by progress, nearest deadline, or persisted custom order.
 */
export function sortGoalItems(
  items: ReadonlyArray<GoalWithProgress>,
  sortMode: GoalSortMode,
  customOrder: ReadonlyArray<string>,
): GoalWithProgress[] {
  const orderIndex = new Map<string, number>();
  customOrder.forEach((id, idx) => orderIndex.set(id, idx));
  const rank = (id: string): number => orderIndex.get(id) ?? Number.MAX_SAFE_INTEGER;

  return items
    .map((item, idx) => ({ item, idx }))
    .sort((a, b) => {
      if (sortMode === 'CUSTOM') {
        const diff = rank(a.item.goal.id) - rank(b.item.goal.id);
        return diff !== 0 ? diff : a.idx - b.idx;
      }

      if (sortMode === 'DEADLINE_ASC') {
        const dateDiff = effectiveGoalDeadline(a.item).localeCompare(
          effectiveGoalDeadline(b.item),
        );
        if (dateDiff !== 0) return dateDiff;
        const progDiff = b.item.overallProgress - a.item.overallProgress;
        if (progDiff !== 0) return progDiff;
        return a.item.goal.title.localeCompare(b.item.goal.title);
      }

      const progDiff =
        sortMode === 'PROGRESS_DESC'
          ? b.item.overallProgress - a.item.overallProgress
          : a.item.overallProgress - b.item.overallProgress;
      if (progDiff !== 0) return progDiff;

      const dateDiff = effectiveGoalDeadline(a.item).localeCompare(
        effectiveGoalDeadline(b.item),
      );
      if (dateDiff !== 0) return dateDiff;
      return a.item.goal.title.localeCompare(b.item.goal.title);
    })
    .map((entry) => entry.item);
}
