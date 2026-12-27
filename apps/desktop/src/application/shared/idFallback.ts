import type { IdGeneratorPort } from '../ports';

/**
 * Devuelve un UUID usando el puerto inyectado o un fallback JS puro
 * (sin imports de `node:crypto`) para tests unitarios que omiten el puerto.
 */
export function resolveNextUuid(idGenerator?: IdGeneratorPort): string {
  if (idGenerator) {
    return idGenerator.nextUuid();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
