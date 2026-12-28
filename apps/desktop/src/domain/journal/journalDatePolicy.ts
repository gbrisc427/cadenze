/**
 * Devuelve la clave de fecha local `YYYY-MM-DD`.
 */
export function getTodayDateKey(now: Date = new Date()): string {
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Prohibe leer o escribir diarios en fechas futuras (`date > today`).
 */
export function assertJournalDateNotFuture(date: string, today: string): void {
  if (date > today) {
    throw new Error(`FUTURE_JOURNAL_FORBIDDEN: ${date}`);
  }
}

/**
 * Politica de escritura de diarios:
 * - Fechas futuras: estrictamente prohibidas.
 * - Fechas pasadas: bloqueadas salvo permiso explicito (`allowPastEdit: true`).
 * - Hoy: permitido siempre.
 */
export function assertJournalDateEditable(
  date: string,
  today: string,
  allowPastEdit = false,
): void {
  assertJournalDateNotFuture(date, today);
  if (date < today && !allowPastEdit) {
    throw new Error(`PAST_JOURNAL_LOCKED: ${date}`);
  }
}
