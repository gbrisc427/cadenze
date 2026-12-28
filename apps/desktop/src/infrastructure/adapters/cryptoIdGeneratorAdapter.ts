import { randomUUID } from 'node:crypto';
import type { IdGeneratorPort } from '../../application/ports';

export class CryptoIdGeneratorAdapter implements IdGeneratorPort {
  nextUuid(): string {
    return randomUUID();
  }
}
