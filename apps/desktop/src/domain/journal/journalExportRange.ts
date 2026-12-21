import type { JournalExportRange } from '@cadenze/shared';

function parseDateUtc(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
}

function formatDateUtc(date: Date): string {
  const year = String(date.getUTCFullYear());
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Filtra las fechas disponibles segun el rango de exportacion solicitado (`week`, `month`, `year`, `all`).
 */
export function filterDatesByExportRange(
  dates: ReadonlyArray<string>,
  range: JournalExportRange,
  referenceDate: string,
): string[] {
  const sorted = [...dates].sort((a, b) => a.localeCompare(b));

  if (range === 'all') {
    return sorted;
  }

  if (range === 'year') {
    const yearPrefix = referenceDate.slice(0, 4);
    return sorted.filter((date) => date.startsWith(`${yearPrefix}-`));
  }

  if (range === 'month') {
    const monthPrefix = referenceDate.slice(0, 7);
    return sorted.filter((date) => date.startsWith(`${monthPrefix}-`));
  }

  // `week`: ventana de 7 dias naturales terminando en referenceDate (inclusive).
  const end = parseDateUtc(referenceDate);
  const start = new Date(end.getTime());
  start.setUTCDate(start.getUTCDate() - 6);
  const startKey = formatDateUtc(start);
  const endKey = formatDateUtc(end);

  return sorted.filter((date) => date >= startKey && date <= endKey);
}
