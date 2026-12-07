import type { AppPingResponse } from '../schemas/app.schema';
import type { UserConfig, UserConfigUpdate } from '../schemas/user-config.schema';
import type {
  VaultCreateRequest,
  VaultPathRequest,
  VaultSessionResult,
  VaultStatus,
} from '../schemas/vault.schema';

/**
 * Contrato tipado expuesto en `window.cadenzeApi` por `preload.ts`.
 * `apps/web` solo consume esta interfaz a traves de sus Gateways desacoplados.
 */
export interface CadenzeApi {
  ping: () => Promise<AppPingResponse>;
  vault: {
    getStatus: () => Promise<VaultStatus>;
    selectFolder: () => Promise<string | null>;
    create: (payload: VaultCreateRequest) => Promise<VaultSessionResult>;
    open: (payload: VaultPathRequest) => Promise<VaultSessionResult>;
    relocate: (payload: VaultPathRequest) => Promise<VaultSessionResult>;
  };
  config: {
    get: () => Promise<UserConfig>;
    update: (payload: UserConfigUpdate) => Promise<UserConfig>;
  };
}
