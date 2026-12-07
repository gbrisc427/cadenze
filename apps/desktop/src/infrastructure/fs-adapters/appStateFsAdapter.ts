import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { AppStateSchema, type AppState } from '@cadenze/shared';
import type { AppStatePort } from '../../application/ports';
import { atomicWriteFile } from './atomicWrite';

const APP_STATE_FILENAME = 'app-state.json';

/**
 * Persiste en `userData/app-state.json` la ruta de la boveda activa usando escritura atomica.
 */
export class AppStateFsAdapter implements AppStatePort {
  constructor(private readonly stateDir: string) {}

  async readState(): Promise<AppState> {
    const filePath = path.join(this.stateDir, APP_STATE_FILENAME);
    if (!existsSync(filePath)) {
      return { activeVaultPath: null };
    }

    const raw = await readFile(filePath, 'utf8');
    return AppStateSchema.parse(JSON.parse(raw));
  }

  async writeState(state: AppState): Promise<void> {
    const validated = AppStateSchema.parse(state);
    await atomicWriteFile(
      this.stateDir,
      APP_STATE_FILENAME,
      `${JSON.stringify(validated, null, 2)}\n`,
    );
  }
}
