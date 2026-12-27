import path from 'node:path';
import { AppStateSchema, type AppState } from '@cadenze/shared';
import type { AppStatePort } from '../../application/ports';
import { readValidatedAbsoluteJson, writeValidatedAbsoluteJson } from './jsonFileStore';

const APP_STATE_FILENAME = 'app-state.json';

export class AppStateFsAdapter implements AppStatePort {
  constructor(private readonly stateDir: string) {}

  private getStateFilePath(): string {
    return path.join(this.stateDir, APP_STATE_FILENAME);
  }

  async readState(): Promise<AppState> {
    return readValidatedAbsoluteJson(
      this.getStateFilePath(),
      AppStateSchema,
      { activeVaultPath: null },
      APP_STATE_FILENAME,
    );
  }

  async writeState(state: AppState): Promise<void> {
    await writeValidatedAbsoluteJson(this.getStateFilePath(), AppStateSchema, state);
  }
}
