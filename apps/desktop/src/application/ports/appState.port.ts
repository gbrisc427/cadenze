import type { AppState } from '@cadenze/shared';

export interface AppStatePort {
  readState(): Promise<AppState>;
  writeState(state: AppState): Promise<void>;
}
