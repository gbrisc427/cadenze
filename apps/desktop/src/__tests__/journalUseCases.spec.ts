import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { afterEach, describe, expect, it } from 'vitest';
import { createDefaultUserConfig } from '@cadenze/shared';
import type { FileExportDialogPort } from '../application/ports';
import { addJournalSection } from '../application/use-cases/journal/addJournalSection';
import { deleteJournalDay } from '../application/use-cases/journal/deleteJournalDay';
import { exportJournalMd } from '../application/use-cases/journal/exportJournalMd';
import { exportJournalZip } from '../application/use-cases/journal/exportJournalZip';
import { getJournalDay } from '../application/use-cases/journal/getJournalDay';
import { listJournalDates } from '../application/use-cases/journal/listJournalDates';
import { saveJournalDay } from '../application/use-cases/journal/saveJournalDay';
import { searchJournal } from '../application/use-cases/journal/searchJournal';
import { AppStateFsAdapter } from '../infrastructure/fs-adapters/appStateFsAdapter';
import { ConfigFsAdapter } from '../infrastructure/fs-adapters/configFsAdapter';
import { JournalFsAdapter } from '../infrastructure/fs-adapters/journalFsAdapter';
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

    const exported = new Map<string, string | Buffer>();
    const fakeDialog: FileExportDialogPort = {
      saveFileDialog: async (opts) => `/fake/${opts.defaultPath}`,
      writeExportFile: async (outputPath, data) => {
        exported.set(outputPath, data);
      },
    };

    const mdRes = await exportJournalMd(
      { date: '2026-12-20' },
      appStatePort,
      journalStorage,
      fakeDialog,
    );
    expect(mdRes.canceled).toBe(false);
    expect(mdRes.exportedFiles).toBe(1);
    expect(exported.get('/fake/2026-12-20.md')).toString();

    const zipRes = await exportJournalZip(
      { range: 'week', referenceDate: '2026-12-21' },
      appStatePort,
      journalStorage,
      fakeDialog,
    );
    expect(zipRes.exportedFiles).toBe(2);
    const zipBuffer = exported.get('/fake/cadenze-journals-week-2026-12-21.zip') as Buffer;
    const loadedZip = await JSZip.loadAsync(zipBuffer);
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
});
