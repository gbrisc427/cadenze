import {
  addDaysUtc,
  formatLocalDateKey,
  type JournalExportRange,
} from '@cadenze/shared';

type DateRangePredicate = (date: string, referenceDate: string) => boolean;

const EXPORT_RANGE_PREDICATES: Record<JournalExportRange, DateRangePredicate> = {
  all: () => true,
  year: (date, referenceDate) => date.startsWith(`${referenceDate.slice(0, 4)}-`),
  month: (date, referenceDate) => date.startsWith(`${referenceDate.slice(0, 7)}-`),
  week: (date, referenceDate) => {
    const startKey = addDaysUtc(referenceDate, -6);
    return date >= startKey && date <= referenceDate;
  },
};

export { formatLocalDateKey };

/**
 * Filtra fechas `YYYY-MM-DD` según el rango de exportación solicitado (RF-JRN-08).
 */
export function filterDatesByExportRange(
  dates: string[],
  range: JournalExportRange,
  referenceDate: string,
): string[] {
  const sorted = [...dates].sort();
  const predicate = EXPORT_RANGE_PREDICATES[range];
  return sorted.filter((date) => predicate(date, referenceDate));
}
