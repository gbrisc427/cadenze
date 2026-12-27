import path from 'node:path';

export interface SafeVaultPathOptions {
  allowRoot?: boolean;
}

/**
 * Resuelve una ruta relativa dentro de la bóveda y bloquea cualquier intento
 * de path traversal, rutas absolutas, bytes nulos o acceso no autorizado a la raíz.
 */
export function resolveSafeVaultPath(
  vaultRoot: string,
  relativePath: string,
  options: SafeVaultPathOptions = {},
): string {
  if (!vaultRoot || vaultRoot.includes('\0') || relativePath.includes('\0')) {
    throw new Error(`Invalid vault relative path: ${relativePath}`);
  }

  if (path.isAbsolute(relativePath)) {
    throw new Error(`Invalid vault relative path: ${relativePath}`);
  }

  const normalizedRoot = path.resolve(vaultRoot);
  const resolvedTarget = path.resolve(normalizedRoot, relativePath);
  const rootWithSep = normalizedRoot.endsWith(path.sep)
    ? normalizedRoot
    : `${normalizedRoot}${path.sep}`;

  if (resolvedTarget === normalizedRoot) {
    if (options.allowRoot) {
      return resolvedTarget;
    }
    throw new Error(`Invalid vault relative path: ${relativePath}`);
  }

  if (!resolvedTarget.startsWith(rootWithSep)) {
    throw new Error(`Path traversal blocked outside vault root: ${relativePath}`);
  }

  return resolvedTarget;
}
