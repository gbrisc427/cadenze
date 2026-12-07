import path from 'node:path';

/**
 * Resuelve una ruta relativa dentro de la boveda y bloquea cualquier intento de path traversal.
 */
export function resolveSafeVaultPath(vaultRoot: string, relativePath: string): string {
  if (!vaultRoot || path.isAbsolute(relativePath)) {
    throw new Error(`Invalid vault relative path: ${relativePath}`);
  }

  const normalizedRoot = path.resolve(vaultRoot);
  const resolvedTarget = path.resolve(normalizedRoot, relativePath);
  const rootWithSep = normalizedRoot.endsWith(path.sep)
    ? normalizedRoot
    : `${normalizedRoot}${path.sep}`;

  if (resolvedTarget !== normalizedRoot && !resolvedTarget.startsWith(rootWithSep)) {
    throw new Error(`Path traversal blocked outside vault root: ${relativePath}`);
  }

  return resolvedTarget;
}
