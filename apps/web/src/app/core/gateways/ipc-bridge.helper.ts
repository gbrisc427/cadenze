import type { CadenzeApi } from '@cadenze/shared';

declare global {
  interface Window {
    cadenzeApi?: CadenzeApi;
  }
}

/** Indica si la app se ejecuta dentro del shell Electron con el preload inyectado. */
export function hasDesktopApi(): boolean {
  return typeof window !== 'undefined' && Boolean(window.cadenzeApi);
}

/**
 * Devuelve el API raíz de Electron o lanza un error explícito si no está disponible.
 */
export function requireDesktopApi(): CadenzeApi {
  if (!window.cadenzeApi) {
    throw new Error('ELECTRON_API_UNAVAILABLE: window.cadenzeApi no está disponible.');
  }
  return window.cadenzeApi;
}

/**
 * Devuelve un namespace IPC concreto o lanza `ELECTRON_RESTART_REQUIRED`
 * si el proceso preload quedó desactualizado respecto al frontend.
 */
export function requireIpcNamespace<K extends keyof CadenzeApi>(
  key: K,
  label: string,
): NonNullable<CadenzeApi[K]> {
  const api = requireDesktopApi();
  const ns = api[key];
  if (!ns) {
    throw new Error(
      `ELECTRON_RESTART_REQUIRED: Reinicia npm run dev para cargar los canales IPC de ${label}.`,
    );
  }
  return ns as NonNullable<CadenzeApi[K]>;
}
