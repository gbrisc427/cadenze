import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { resolveSafeVaultPath } from '../../domain/shared/vaultPathGuard';

/**
 * Escribe un archivo de forma atomica dentro de la boveda (.tmp + rename)
 * para evitar corrupcion de ficheros .md o .json ante cierres abruptos.
 */
export async function atomicWriteFile(
  vaultRoot: string,
  relativePath: string,
  content: string,
): Promise<string> {
  const targetPath = resolveSafeVaultPath(vaultRoot, relativePath);
  const parentDir = path.dirname(targetPath);

  await mkdir(parentDir, { recursive: true });

  const tempPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tempPath, content, 'utf8');
  await rename(tempPath, targetPath);

  return targetPath;
}
