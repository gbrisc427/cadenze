import type { AppPingResponse } from '../schemas/app.schema';

/**
 * Contrato tipado expuesto en `window.cadenzeApi` por `preload.ts`.
 * `apps/web` solo consume esta interfaz a traves de sus Gateways desacoplados.
 */
export interface CadenzeApi {
  ping: () => Promise<AppPingResponse>;
}
