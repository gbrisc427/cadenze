import { randomUUID } from 'node:crypto';
import { mkdir, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { resolveSafeVaultPath } from './vaultPathGuard';

const writeQueues = new Map<string, Promise<void>>();
const RETRYABLE_RENAME_CODES = new Set(['EPERM', 'EBUSY']);

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function renameWithRetry(tempPath: string, targetPath: string): Promise<void> {
  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await rename(tempPath, targetPath);
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      if (!code || !RETRYABLE_RENAME_CODES.has(code) || attempt === maxAttempts) {
        throw error;
      }
      await waitMs(attempt * 15);
    }
  }
}

async function enqueueFileWrite<T>(resolvedPath: string, task: () => Promise<T>): Promise<T> {
  const previous = writeQueues.get(resolvedPath) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  writeQueues.set(resolvedPath, chained);

  await previous;
  try {
    return await task();
  } finally {
    release();
    if (writeQueues.get(resolvedPath) === chained) {
      writeQueues.delete(resolvedPath);
    }
  }
}

/**
 * Escribe un archivo de forma atómica y serializada en una ruta absoluta
 * (.tmp único + rename + limpieza garantizada ante error).
 */
export async function atomicWriteAbsolutePath(
  targetPath: string,
  content: string | Uint8Array,
): Promise<string> {
  const resolvedPath = path.resolve(targetPath);

  return enqueueFileWrite(resolvedPath, async () => {
    await mkdir(path.dirname(resolvedPath), { recursive: true });
    const tempPath = `${resolvedPath}.${process.pid}.${randomUUID()}.tmp`;
    try {
      if (typeof content === 'string') {
        await writeFile(tempPath, content, 'utf8');
      } else {
        await writeFile(tempPath, content);
      }
      await renameWithRetry(tempPath, resolvedPath);
      return resolvedPath;
    } catch (error) {
      await unlink(tempPath).catch(() => undefined);
      throw error;
    }
  });
}

/**
 * Escribe un archivo de forma atómica dentro de la bóveda (.tmp + rename)
 * para evitar corrupción de ficheros .md o .json ante cierres abruptos o escrituras concurrentes.
 */
export async function atomicWriteFile(
  vaultRoot: string,
  relativePath: string,
  content: string,
): Promise<string> {
  const targetPath = resolveSafeVaultPath(vaultRoot, relativePath);
  return atomicWriteAbsolutePath(targetPath, content);
}
