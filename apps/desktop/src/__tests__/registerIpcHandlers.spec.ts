import { describe, expect, it, vi } from 'vitest';
import { IPC_CHANNELS } from '@cadenze/shared';
import type { DesktopPorts } from '../compositionRoot';

const handlers = new Map<string, (...args: unknown[]) => unknown>();
const removedChannels: string[] = [];

vi.mock('electron', () => ({
  app: { getPath: () => '/tmp' },
  ipcMain: {
    handle: vi.fn((channel: string, handler: (...args: unknown[]) => unknown) => {
      handlers.set(channel, handler);
    }),
    removeHandler: vi.fn((channel: string) => {
      removedChannels.push(channel);
      handlers.delete(channel);
    }),
  },
}));

import { registerIpcHandlers } from '../infrastructure/ipc/registerIpcHandlers';

function createMockPorts(): DesktopPorts {
  return {
    appStatePort: {
      readState: vi.fn(async () => ({ activeVaultPath: '/mock/vault' })),
      writeState: vi.fn(async () => undefined),
    },
    vaultPort: {
      directoryExists: vi.fn(async () => true),
      ensureVaultStructure: vi.fn(async () => undefined),
    },
    configPort: {
      readConfig: vi.fn(async () => null),
      writeConfig: vi.fn(async () => undefined),
    },
    journalStorage: {
      readRawDay: vi.fn(async () => null),
      writeRawDay: vi.fn(async () => undefined),
      deleteRawDay: vi.fn(async () => true),
      listJournalDates: vi.fn(async () => []),
      readMonthlyIndex: vi.fn(async () => null),
      writeMonthlyIndex: vi.fn(async () => undefined),
      listMonthlyIndexMonths: vi.fn(async () => []),
    },
    habitRepo: {
      readHabits: vi.fn(async () => []),
      writeHabits: vi.fn(async () => undefined),
      readMonthlyBucket: vi.fn(async () => null),
      writeMonthlyBucket: vi.fn(async () => undefined),
      listBucketMonths: vi.fn(async () => []),
      purgeHabitFromAllBuckets: vi.fn(async () => undefined),
    },
    stateRepo: {
      readStates: vi.fn(async () => []),
      writeStates: vi.fn(async () => undefined),
      readMonthlyBucket: vi.fn(async () => null),
      writeMonthlyBucket: vi.fn(async () => undefined),
      listBucketMonths: vi.fn(async () => []),
      purgeStateFromAllBuckets: vi.fn(async () => undefined),
    },
    goalRepo: {
      readGoals: vi.fn(async () => []),
      writeGoals: vi.fn(async () => undefined),
    },
    dialogPort: {
      selectVaultDirectory: vi.fn(async () => '/selected/vault'),
      saveFileDialog: vi.fn(async () => null),
    },
    fileExportPort: {
      writeExportFile: vi.fn(async () => undefined),
    },
    zipArchiver: {
      archiveFiles: vi.fn(async () => new Uint8Array()),
    },
    clock: {
      now: () => new Date('2026-12-27T10:00:00.000Z'),
      todayDateKey: () => '2026-12-27',
    },
    idGenerator: {
      nextUuid: () => '00000000-0000-4000-8000-000000000099',
    },
    goalStatusSync: {
      syncForVault: vi.fn(async () => undefined),
    },
  };
}

describe('registerIpcHandlers', () => {
  it('registers all IPC_CHANNELS with injected mock ports and validates payloads', async () => {
    handlers.clear();
    removedChannels.length = 0;

    const ports = createMockPorts();
    registerIpcHandlers(ports);

    const expectedChannels = Object.values(IPC_CHANNELS).sort();
    expect([...handlers.keys()].sort()).toEqual(expectedChannels);
    expect([...removedChannels].sort()).toEqual(expectedChannels);

    const vaultSelect = handlers.get(IPC_CHANNELS.VAULT_SELECT)!;
    await expect(vaultSelect({})).resolves.toBe('/selected/vault');
    expect(ports.dialogPort.selectVaultDirectory).toHaveBeenCalledTimes(1);

    const habitCreate = handlers.get(IPC_CHANNELS.HABIT_CREATE)!;
    await expect(habitCreate({}, { invalid: true })).rejects.toThrowError(/INVALID_IPC_PAYLOAD/);

    const vaultOpen = handlers.get(IPC_CHANNELS.VAULT_OPEN)!;
    await expect(vaultOpen({}, { vaultPath: 'relative/path' })).rejects.toThrowError(
      /INVALID_VAULT_PATH/,
    );

    const journalGetDay = handlers.get(IPC_CHANNELS.JOURNAL_GET_DAY)!;
    await expect(journalGetDay({}, '2026-12-27')).rejects.toThrowError(/INVALID_IPC_PAYLOAD/);
    await expect(journalGetDay({}, { date: '2026-12-27' })).resolves.toMatchObject({
      date: '2026-12-27',
    });

    const journalDeleteDay = handlers.get(IPC_CHANNELS.JOURNAL_DELETE_DAY)!;
    await expect(journalDeleteDay({}, '2026-12-27')).rejects.toThrowError(/INVALID_IPC_PAYLOAD/);
    await expect(journalDeleteDay({}, { date: '2026-12-27' })).resolves.toBeUndefined();
    expect(ports.journalStorage.deleteRawDay).toHaveBeenCalledWith('/mock/vault', '2026-12-27');
  });
});
