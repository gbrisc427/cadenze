import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { IPC_CHANNELS } from '@cadenze/shared';

describe('preload sandbox compatibility', () => {
  const preloadPath = path.resolve(__dirname, '../preload.ts');

  it('does not contain runtime imports outside electron', async () => {
    const source = await readFile(preloadPath, 'utf8');
    const runtimeImportRegex = /^\s*import\s+(?!type\b).*?\sfrom\s+['"]([^'"]+)['"]/gm;

    const runtimeSpecifiers: string[] = [];
    for (const match of source.matchAll(runtimeImportRegex)) {
      if (match[1]) {
        runtimeSpecifiers.push(match[1]);
      }
    }

    expect(runtimeSpecifiers).toEqual(['electron']);
    expect(source).not.toMatch(/require\s*\(\s*['"](?!electron['"])/);
  });

  it('declares an exact bijection of keys and values with @cadenze/shared IPC_CHANNELS', async () => {
    const source = await readFile(preloadPath, 'utf8');
    const channelsBlockMatch = source.match(/const CHANNELS = \{([\s\S]*?)\} as const/);
    expect(channelsBlockMatch).not.toBeNull();

    const block = channelsBlockMatch?.[1] ?? '';
    const entryRegex = /^\s*([A-Z0-9_]+):\s*'([^']+)'/gm;
    const entries = [...block.matchAll(entryRegex)];

    const preloadKeys = entries.map(([, key]) => key!).sort();
    const sharedKeys = Object.keys(IPC_CHANNELS).sort();
    expect(preloadKeys).toEqual(sharedKeys);

    for (const [, key, value] of entries) {
      expect(IPC_CHANNELS[key as keyof typeof IPC_CHANNELS]).toBe(value);
    }
  });

  it('wraps journal date arguments as { date } objects for IPC schema validation', async () => {
    const source = await readFile(preloadPath, 'utf8');
    expect(source).toMatch(/ipcRenderer\.invoke\(CHANNELS\.JOURNAL_GET_DAY,\s*\{\s*date\s*\}\)/);
    expect(source).toMatch(/ipcRenderer\.invoke\(CHANNELS\.JOURNAL_DELETE_DAY,\s*\{\s*date\s*\}\)/);
  });
});
