import { pathToFileURL } from 'node:url';

const LOCAL_DEV_HOSTS = new Set(['localhost', '127.0.0.1']);
const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['https:', 'mailto:']);

/**
 * Permite cargar una URL de desarrollo únicamente fuera de producción
 * y siempre restringida a localhost / 127.0.0.1 sobre HTTP.
 */
export function resolveAllowedDevUrl(
  devUrl: string | undefined,
  isPackaged: boolean,
): string | null {
  if (isPackaged || !devUrl) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(devUrl);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'http:' || !LOCAL_DEV_HOSTS.has(parsed.hostname)) {
    return null;
  }

  return parsed.toString();
}

/**
 * Autoriza la apertura de enlaces externos en el navegador del sistema
 * únicamente para protocolos seguros (https: y mailto:).
 */
export function isAllowedExternalUrl(targetUrl: string): boolean {
  try {
    const parsed = new URL(targetUrl);
    return ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

/**
 * Restringe la navegación de la ventana principal al origen de desarrollo autorizado
 * o al bundle HTML local empaquetado.
 */
export function isAllowedNavigationUrl(
  targetUrl: string,
  allowedDevUrl: string | null,
  allowedIndexHtmlPath?: string,
): boolean {
  let parsed: URL;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return false;
  }

  if (allowedDevUrl) {
    try {
      const devOrigin = new URL(allowedDevUrl).origin;
      if (parsed.origin === devOrigin) {
        return true;
      }
    } catch {
      return false;
    }
  }

  if (parsed.protocol === 'file:') {
    if (!allowedIndexHtmlPath) {
      return true;
    }
    const allowedFileUrl = pathToFileURL(allowedIndexHtmlPath).href;
    const targetBase = parsed.href.split('#')[0] ?? '';
    const allowedBase = allowedFileUrl.split('#')[0] ?? '';
    if (process.platform === 'win32') {
      return targetBase.toLowerCase() === allowedBase.toLowerCase();
    }
    return targetBase === allowedBase;
  }

  return false;
}
