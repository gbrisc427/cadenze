/**
 * Rutas relativas canónicas dentro de una Bóveda CADENZE.
 * Módulo puro (cero imports de `node:*`) para reutilizarse desde dominio, aplicación e infraestructura.
 */
export const VAULT_PATHS = {
  META_DIR: '.cadenze',
  CONFIG: '.cadenze/config.json',
  HABITS: '.cadenze/habits.json',
  STATES: '.cadenze/states.json',
  GOALS: '.cadenze/goals.json',
  HABIT_LOGS_DIR: '.cadenze/habit-logs',
  STATE_LOGS_DIR: '.cadenze/state-logs',
  JOURNAL_INDEX_DIR: '.cadenze/journal-index',
  JOURNALS_DIR: 'journals',
} as const;

export function buildJournalRelativePath(dateKey: string): string {
  const year = dateKey.slice(0, 4);
  const month = dateKey.slice(5, 7);
  return `${VAULT_PATHS.JOURNALS_DIR}/${year}/${month}/${dateKey}.md`;
}

export function buildJournalMonthlyIndexPath(monthKey: string): string {
  return `${VAULT_PATHS.JOURNAL_INDEX_DIR}/${monthKey}.json`;
}

export function buildHabitBucketPath(monthKey: string): string {
  return `${VAULT_PATHS.HABIT_LOGS_DIR}/${monthKey}.json`;
}

export function buildStateBucketPath(monthKey: string): string {
  return `${VAULT_PATHS.STATE_LOGS_DIR}/${monthKey}.json`;
}
