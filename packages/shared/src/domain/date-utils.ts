const MS_PER_DAY = 86_400_000;

/** Rellena un entero con cero a la izquierda hasta 2 dígitos. */
export function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Formatea una instancia `Date` como clave local `YYYY-MM-DD`. */
export function formatLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Convierte una clave `YYYY-MM-DD` a `Date` en medianoche UTC (sin deriva de zona horaria). */
export function parseDateKeyUtc(dateKey: string): Date {
  const year = Number(dateKey.slice(0, 4));
  const month = Number(dateKey.slice(5, 7));
  const day = Number(dateKey.slice(8, 10));
  return new Date(Date.UTC(year, month - 1, day));
}

/** Convierte una instancia `Date` UTC en clave `YYYY-MM-DD`. */
export function formatDateKeyUtc(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

/** Suma `deltaDays` días calendario en UTC a una clave `YYYY-MM-DD`. */
export function addDaysUtc(dateKey: string, deltaDays: number): string {
  const d = parseDateKeyUtc(dateKey);
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return formatDateKeyUtc(d);
}

/** Número de días de un mes dado (`monthIndexZeroBased` en rango 0..11). */
export function getDaysInMonthUtc(year: number, monthIndexZeroBased: number): number {
  return new Date(Date.UTC(year, monthIndexZeroBased + 1, 0)).getUTCDate();
}

/** Número de días de una clave mensual `YYYY-MM`. */
export function getDaysInMonthFromKey(monthKey: string): number {
  const year = Number(monthKey.slice(0, 4));
  const month = Number(monthKey.slice(5, 7));
  return getDaysInMonthUtc(year, month - 1);
}

/** Devuelve el lunes (inicio de semana ISO) correspondiente a `dateKey`. */
export function getMondayOfWeekUtc(dateKey: string): string {
  const d = parseDateKeyUtc(dateKey);
  const weekday = d.getUTCDay(); // 0=domingo .. 6=sábado
  const offsetToMonday = weekday === 0 ? -6 : 1 - weekday;
  d.setUTCDate(d.getUTCDate() + offsetToMonday);
  return formatDateKeyUtc(d);
}

/** Diferencia en días enteros (`toKey - fromKey`) usando medianoche UTC. */
export function daysBetweenDateKeys(fromKey: string, toKey: string): number {
  const fromMs = parseDateKeyUtc(fromKey).getTime();
  const toMs = parseDateKeyUtc(toKey).getTime();
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

/** Clave de semana ISO `YYYY-Www` para una fecha `YYYY-MM-DD`. */
export function getIsoWeekKeyUtc(dateKey: string): string {
  const d = parseDateKeyUtc(dateKey);
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(((d.getTime() - yearStart.getTime()) / MS_PER_DAY + 1) / 7);
  return `${d.getUTCFullYear()}-W${pad2(weekNum)}`;
}

/** Lanza error si `dateKey` es estrictamente posterior a `todayKey`. */
export function assertDateNotFuture(
  dateKey: string,
  todayKey: string,
  errorCode: string = 'FUTURE_LOG_FORBIDDEN',
): void {
  if (dateKey > todayKey) {
    throw new Error(`${errorCode}: ${dateKey} > ${todayKey}`);
  }
}
