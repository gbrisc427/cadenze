import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultUserConfig } from '@cadenze/shared';
import type { FileExportPort, NativeDialogPort } from '../application/ports';
import { addJournalSection } from '../application/use-cases/journal/addJournalSection';
import { deleteJournalDay } from '../application/use-cases/journal/deleteJournalDay';
import { deleteJournalSection } from '../application/use-cases/journal/deleteJournalSection';
import { exportJournalMd } from '../application/use-cases/journal/exportJournalMd';
import { exportJournalZip } from '../application/use-cases/journal/exportJournalZip';
import { getJournalDay } from '../application/use-cases/journal/getJournalDay';
import { listJournalDates } from '../application/use-cases/journal/listJournalDates';
import { listReferenceables } from '../application/use-cases/journal/listReferenceables';
import { saveJournalDay } from '../application/use-cases/journal/saveJournalDay';
import { searchJournal } from '../application/use-cases/journal/searchJournal';
import { JsZipArchiverAdapter } from '../infrastructure/adapters/jsZipArchiverAdapter';
import { AppStateFsAdapter } from '../infrastructure/fs-adapters/appStateFsAdapter';
import { ConfigFsAdapter } from '../infrastructure/fs-adapters/configFsAdapter';
import { GoalFsAdapter } from '../infrastructure/fs-adapters/goalFsAdapter';
import { HabitFsAdapter } from '../infrastructure/fs-adapters/habitFsAdapter';
import { JournalFsAdapter } from '../infrastructure/fs-adapters/journalFsAdapter';
import { StateFsAdapter } from '../infrastructure/fs-adapters/stateFsAdapter';
import { atomicWriteFile } from '../infrastructure/fs-adapters/atomicWrite';

describe('Journal use cases & FS adapter (TF-I2-01..TF-I2-06)', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  async function setupVault() {
    const stateDir = await mkdtemp(path.join(os.tmpdir(), 'cadenze-jrn-state-'));
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-jrn-vault-'));
    tempDirs.push(stateDir, vaultRoot);

    const appStatePort = new AppStateFsAdapter(stateDir);
    const configPort = new ConfigFsAdapter();
    const journalStorage = new JournalFsAdapter();

    await appStatePort.writeState({ activeVaultPath: vaultRoot });
    await configPort.writeConfig(
      vaultRoot,
      createDefaultUserConfig({
        username: 'Gabriel',
        sectionSeparator: '+=+=+=+=+=+=',
        onboardingCompleted: true,
      }),
    );

    return { vaultRoot, appStatePort, configPort, journalStorage };
  }

  it('TF-I2-01: addJournalSection uses configured separator and syncs monthly index', async () => {
    const { vaultRoot, appStatePort, configPort, journalStorage } = await setupVault();

    const result = await addJournalSection(
      { date: '2026-12-21', time: '14:35' },
      appStatePort,
      configPort,
      journalStorage,
      new Date('2026-12-21T14:35:00'),
    );

    expect(result.rawMarkdown).toContain('14:35 +=+=+=+=+=+=');
    expect(result.sections).toHaveLength(1);

    const index = await journalStorage.readMonthlyIndex(vaultRoot, '2026-12');
    expect(index?.days['2026-12-21']?.sections).toHaveLength(1);
    expect(index?.days['2026-12-21']?.sections[0]?.time).toBe('14:35');
  });

  it('TF-I2-03: getJournalDay refactors external text written above the first separator', async () => {
    const { vaultRoot, appStatePort, journalStorage } = await setupVault();

    await atomicWriteFile(
      vaultRoot,
      'journals/2026/12/2026-12-20.md',
      'Basura externa\n09:00 _____\n# Nota real\nCuerpo\nCola final',
    );

    const loaded = await getJournalDay(
      '2026-12-20',
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00'),
    );
    expect(loaded.wasRefactored).toBe(true);
    expect(loaded.rawMarkdown).not.toContain('Basura externa');
    expect(loaded.rawMarkdown).toContain('Cola final');

    const persistedOnDisk = await readFile(
      path.join(vaultRoot, 'journals/2026/12/2026-12-20.md'),
      'utf8',
    );
    expect(persistedOnDisk).not.toContain('Basura externa');
  });

  it('TF-I2-05: searchJournal classifies hits by heading, #tag and free text', async () => {
    const { appStatePort, journalStorage } = await setupVault();

    await saveJournalDay(
      {
        date: '2026-12-18',
        rawMarkdown: '10:00 _____\n# Sesion Arquitectura\nRevision del parser continuo. #backend',
        allowPastEdit: true,
      },
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00'),
    );
    await saveJournalDay(
      {
        date: '2026-12-19',
        rawMarkdown: '20:00 _____\n# Reflexion\nDia tranquilo de lectura. #lectura #foco',
        allowPastEdit: true,
      },
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00'),
    );

    const headingHits = await searchJournal(
      { query: 'Arquitectura', mode: 'heading' },
      appStatePort,
      journalStorage,
    );
    expect(headingHits).toHaveLength(1);
    expect(headingHits[0]?.date).toBe('2026-12-18');
    expect(headingHits[0]?.matchedBy).toContain('heading');

    const tagHits = await searchJournal(
      { query: '#foco', mode: 'tag' },
      appStatePort,
      journalStorage,
    );
    expect(tagHits).toHaveLength(1);
    expect(tagHits[0]?.date).toBe('2026-12-19');
    expect(tagHits[0]?.matchedBy).toEqual(['tag']);

    const textHits = await searchJournal(
      { query: 'lectura', mode: 'text' },
      appStatePort,
      journalStorage,
    );
    expect(textHits).toHaveLength(1);
    expect(textHits[0]?.date).toBe('2026-12-19');
  });

  it('TF-I2-06: exportJournalMd and exportJournalZip generate valid files by range', async () => {
    const { appStatePort, journalStorage } = await setupVault();

    await saveJournalDay(
      { date: '2026-12-15', rawMarkdown: '08:00 _____\n# Dia 15', allowPastEdit: true },
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00'),
    );
    await saveJournalDay(
      { date: '2026-12-20', rawMarkdown: '08:00 _____\n# Dia 20', allowPastEdit: true },
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00'),
    );
    await saveJournalDay(
      { date: '2026-11-10', rawMarkdown: '08:00 _____\n# Noviembre', allowPastEdit: true },
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00'),
    );

    const exported = new Map<string, string | Uint8Array>();
    const fakeDialog: NativeDialogPort = {
      selectVaultDirectory: async () => null,
      saveFileDialog: async (opts) => `/fake/${opts.defaultPath}`,
    };
    const fakeFileExport: FileExportPort = {
      writeExportFile: async (outputPath, data) => {
        exported.set(outputPath, data);
      },
    };
    const zipArchiver = new JsZipArchiverAdapter();

    const mdRes = await exportJournalMd(
      { date: '2026-12-20' },
      appStatePort,
      journalStorage,
      fakeDialog,
      fakeFileExport,
    );
    expect(mdRes.canceled).toBe(false);
    expect(mdRes.exportedFiles).toBe(1);
    expect(exported.get('/fake/2026-12-20.md')).toBeDefined();

    const zipRes = await exportJournalZip(
      { range: 'week', referenceDate: '2026-12-21' },
      appStatePort,
      journalStorage,
      fakeDialog,
      fakeFileExport,
      zipArchiver,
    );
    expect(zipRes.exportedFiles).toBe(2);
    const zipBytes = exported.get('/fake/cadenze-journals-week-2026-12-21.zip') as Uint8Array;
    const loadedZip = await JSZip.loadAsync(zipBytes);
    expect(Object.keys(loadedZip.files)).toContain('journals/2026/12/2026-12-15.md');
    expect(Object.keys(loadedZip.files)).toContain('journals/2026/12/2026-12-20.md');
    expect(Object.keys(loadedZip.files)).not.toContain('journals/2026/11/2026-11-10.md');
  });

  it('deleteJournalDay removes markdown file, cleans monthly index & search, and rejects invalid dates', async () => {
    const { vaultRoot, appStatePort, journalStorage } = await setupVault();

    await saveJournalDay(
      {
        date: '2026-12-20',
        rawMarkdown: '10:00 _____\n# Nota a borrar\nContenido unico de prueba #borrar',
        allowPastEdit: true,
      },
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00'),
    );

    expect(await listJournalDates(appStatePort, journalStorage)).toContain('2026-12-20');
    expect(
      await searchJournal({ query: 'borrar', mode: 'all' }, appStatePort, journalStorage),
    ).toHaveLength(1);

    await deleteJournalDay('2026-12-20', appStatePort, journalStorage);

    expect(await journalStorage.readRawDay(vaultRoot, '2026-12-20')).toBeNull();
    expect(await listJournalDates(appStatePort, journalStorage)).not.toContain('2026-12-20');
    const index = await journalStorage.readMonthlyIndex(vaultRoot, '2026-12');
    expect(index?.days['2026-12-20']).toBeUndefined();
    expect(
      await searchJournal({ query: 'borrar', mode: 'all' }, appStatePort, journalStorage),
    ).toHaveLength(0);

    // Idempotent second deletion
    await expect(
      deleteJournalDay('2026-12-20', appStatePort, journalStorage),
    ).resolves.toBeUndefined();

    // Reject path traversal / invalid date format
    await expect(
      deleteJournalDay('../etc/passwd', appStatePort, journalStorage),
    ).rejects.toThrow();
  });

  it('deleteJournalSection deletes the file and monthly index entry when removing the last section', async () => {
    const { vaultRoot, appStatePort, journalStorage } = await setupVault();

    await saveJournalDay(
      {
        date: '2026-12-20',
        rawMarkdown: '10:00 _____\n# Unica seccion\nContenido',
        allowPastEdit: true,
      },
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00'),
    );

    const res = await deleteJournalSection(
      { date: '2026-12-20', sectionIndex: 0, allowPastEdit: true },
      appStatePort,
      journalStorage,
      new Date('2026-12-21T12:00:00'),
    );

    expect(res).toEqual({
      date: '2026-12-20',
      rawMarkdown: '',
      sections: [],
      exists: false,
      wasRefactored: false,
      updatedAt: null,
    });
    expect(await journalStorage.readRawDay(vaultRoot, '2026-12-20')).toBeNull();
    expect(await listJournalDates(appStatePort, journalStorage)).not.toContain('2026-12-20');
    const index = await journalStorage.readMonthlyIndex(vaultRoot, '2026-12');
    expect(index?.days['2026-12-20']).toBeUndefined();
  });

  it('listReferenceables filters archived habits/states and abandoned goals using aggregate ports', async () => {
    const { vaultRoot, appStatePort } = await setupVault();
    const habitRepo = new HabitFsAdapter();
    const stateRepo = new StateFsAdapter();
    const goalRepo = new GoalFsAdapter();
    const ts = new Date('2026-12-21T12:00:00Z').toISOString();

    await habitRepo.writeHabits(vaultRoot, [
      { id: '00000000-0000-4000-8000-000000000001', name: 'Activo', modality: 'BOOLEAN', recurrence: 'DAILY', targetThreshold: 1, heatmapRange: 'WEEK', archived: false, createdAt: ts },
      { id: '00000000-0000-4000-8000-000000000002', name: 'Archivado', modality: 'BOOLEAN', recurrence: 'DAILY', targetThreshold: 1, heatmapRange: 'WEEK', archived: true, createdAt: ts },
    ]);
    await stateRepo.writeStates(vaultRoot, [
      { id: '00000000-0000-4000-8000-000000000003', name: 'Energía', minScale: 0, maxScale: 10, decimalPlaces: 0, chartRange: 'MONTH', archived: false, createdAt: ts },
      { id: '00000000-0000-4000-8000-000000000004', name: 'Viejo', minScale: 0, maxScale: 10, decimalPlaces: 0, chartRange: 'MONTH', archived: true, createdAt: ts },
    ]);
    await goalRepo.writeGoals(vaultRoot, [
      { id: '00000000-0000-4000-8000-000000000005', title: 'Meta viva', status: 'ACTIVE', recurrence: 'NONE', computationType: 'MILESTONES', startDate: '2026-12-01', deadline: '2026-12-31', milestones: [], milestonePeriodCompletions: {}, targetDirection: 'AT_LEAST', createdAt: ts },
      { id: '00000000-0000-4000-8000-000000000006', title: 'Meta abandonada', status: 'ABANDONED', recurrence: 'NONE', computationType: 'MILESTONES', startDate: '2026-12-01', deadline: '2026-12-31', milestones: [], milestonePeriodCompletions: {}, targetDirection: 'AT_LEAST', createdAt: ts },
    ]);

    const refs = await listReferenceables(appStatePort, habitRepo, stateRepo, goalRepo);
    expect(refs).toEqual([
      { id: '00000000-0000-4000-8000-000000000001', type: 'habit', name: 'Activo' },
      { id: '00000000-0000-4000-8000-000000000003', type: 'state', name: 'Energía' },
      { id: '00000000-0000-4000-8000-000000000005', type: 'goal', name: 'Meta viva' },
    ]);
  });
});
