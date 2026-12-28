import { readFile } from 'node:fs/promises';
import type { z } from 'zod';
import { atomicWriteAbsolutePath, atomicWriteFile } from './atomicWrite';
import { resolveSafeVaultPath } from './vaultPathGuard';

function isEnoent(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === 'ENOENT';
}

function parseJsonValidated<T>(
  raw: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  label: string,
): T {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`CORRUPT_VAULT_FILE (${label}): ${message}`);
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`CORRUPT_VAULT_FILE (${label}): ${result.error.message}`);
  }
  return result.data;
}

/**
 * Lee y valida un fichero JSON dentro de la bóveda usando E/S asíncrona (sin `existsSync`).
 * Si el fichero no existe (`ENOENT`), devuelve `fallback`.
 */
export async function readValidatedVaultJson<T>(
  vaultRoot: string,
  relativePath: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  fallback: T,
): Promise<T> {
  const targetPath = resolveSafeVaultPath(vaultRoot, relativePath);
  let raw: string;
  try {
    raw = await readFile(targetPath, 'utf8');
  } catch (error) {
    if (isEnoent(error)) {
      return fallback;
    }
    throw error;
  }

  return parseJsonValidated(raw, schema, relativePath);
}

/**
 * Valida y escribe atómicamente un fichero JSON dentro de la bóveda.
 */
export async function writeValidatedVaultJson<T>(
  vaultRoot: string,
  relativePath: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  data: T,
): Promise<void> {
  const validated = schema.parse(data);
  await atomicWriteFile(vaultRoot, relativePath, `${JSON.stringify(validated, null, 2)}\n`);
}

/**
 * Lee y valida un fichero JSON por ruta absoluta (para estado global de la app en `userData`).
 */
export async function readValidatedAbsoluteJson<T>(
  absolutePath: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  fallback: T,
  label: string,
): Promise<T> {
  let raw: string;
  try {
    raw = await readFile(absolutePath, 'utf8');
  } catch (error) {
    if (isEnoent(error)) {
      return fallback;
    }
    throw error;
  }

  return parseJsonValidated(raw, schema, label);
}

/**
 * Valida y escribe atómicamente un fichero JSON por ruta absoluta.
 */
export async function writeValidatedAbsoluteJson<T>(
  absolutePath: string,
  schema: z.ZodType<T, z.ZodTypeDef, unknown>,
  data: T,
): Promise<void> {
  const validated = schema.parse(data);
  await atomicWriteAbsolutePath(absolutePath, `${JSON.stringify(validated, null, 2)}\n`);
}
