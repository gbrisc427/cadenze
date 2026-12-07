export const IPC_CHANNELS = {
  APP_PING: 'app:ping',
  VAULT_STATUS: 'vault:status',
  VAULT_SELECT: 'vault:select',
  VAULT_CREATE: 'vault:create',
  VAULT_OPEN: 'vault:open',
  VAULT_RELOCATE: 'vault:relocate',
  CONFIG_GET: 'config:get',
  CONFIG_UPDATE: 'config:update',
  JOURNAL_GET_DAY: 'journal:getDay',
  JOURNAL_SAVE_DAY: 'journal:saveDay',
  HABIT_LIST: 'habit:list',
  STATE_LIST: 'state:list',
  GOAL_LIST: 'goal:list',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];
