import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { searchJournal } from '../application/use-cases/journal/searchJournal';
import { createVault, type VaultSessionDeps } from '../application/use-cases/vault/createVault';
import { getVaultStatus } from '../application/use-cases/vault/getVaultStatus';
import { openVault } from '../application/use-cases/vault/openVault';
import { relocateVault } from '../application/use-cases/vault/relocateVault';
import { CryptoIdGeneratorAdapter } from '../infrastructure/adapters/cryptoIdGeneratorAdapter';
import { AppStateFsAdapter } from '../infrastructure/fs-adapters/appStateFsAdapter';
import { ConfigFsAdapter } from '../infrastructure/fs-adapters/configFsAdapter';
import { GoalFsAdapter } from '../infrastructure/fs-adapters/goalFsAdapter';
import { HabitFsAdapter } from '../infrastructure/fs-adapters/habitFsAdapter';
import { JournalFsAdapter } from '../infrastructure/fs-adapters/journalFsAdapter';
import { StateFsAdapter } from '../infrastructure/fs-adapters/stateFsAdapter';
import { VaultFsAdapter } from '../infrastructure/fs-adapters/vaultFsAdapter';

describe('Vault lifecycle, idempotent Onboarding & Relocation (TF-I1-02, TF-I1-04)', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  function buildDeps(stateDir: string): VaultSessionDeps {
    return {
      appStatePort: new AppStateFsAdapter(stateDir),
      vaultPort: new VaultFsAdapter(),
      configPort: new ConfigFsAdapter(),
      journalStorage: new JournalFsAdapter(),
      habitCatalog: new HabitFsAdapter(),
      stateCatalog: new StateFsAdapter(),
      goalRepo: new GoalFsAdapter(),
      idGenerator: new CryptoIdGeneratorAdapter(),
    };
  }

  it('TF-I1-02: seeds and indexes welcome note, sample habit and sample state once', async () => {
    const stateDir = await mkdtemp(path.join(os.tmpdir(), 'cadenze-state-'));
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-'));
    tempDirs.push(stateDir, vaultRoot);

    const deps = buildDeps(stateDir);
    const fixedDate = new Date('2026-12-07T10:30:00.000Z');
    const created = await createVault(
      { vaultPath: vaultRoot, username: 'Gabriel', language: 'es' },
      deps,
      fixedDate,
    );

    expect(created.status.hasVault).toBe(true);
    expect(created.config.onboardingCompleted).toBe(true);

    const year = String(fixedDate.getFullYear());
    const month = String(fixedDate.getMonth() + 1).padStart(2, '0');
    const day = String(fixedDate.getDate()).padStart(2, '0');
    const welcomeJournalPath = path.join(vaultRoot, 'journals', year, month, `${year}-${month}-${day}.md`);

    expect(existsSync(welcomeJournalPath)).toBe(true);
    expect(existsSync(path.join(vaultRoot, '.cadenze', 'habits.json'))).toBe(true);
    expect(existsSync(path.join(vaultRoot, '.cadenze', 'states.json'))).toBe(true);
    expect(existsSync(path.join(vaultRoot, '.cadenze', 'goals.json'))).toBe(true);

    const welcomeMd = await readFile(welcomeJournalPath, 'utf8');
    expect(welcomeMd).toContain('Bienvenido a CADENZE, Gabriel');

    // Onboarding note must be searchable immediately (indexed during seedOnboarding).
    const tagHits = await searchJournal(
      { query: 'bienvenida', mode: 'tag' },
      deps.appStatePort,
      deps.journalStorage,
    );
    expect(tagHits.length).toBe(1);

    // Simular borrado de la nota de bienvenida por el usuario
    await rm(welcomeJournalPath);
    expect(existsSync(welcomeJournalPath)).toBe(false);

    // Reabrir bóveda NO debe regenerar los datos de onboarding
    const reopened = await openVault({ vaultPath: vaultRoot }, deps, fixedDate);
    expect(reopened.config.onboardingCompleted).toBe(true);
    expect(existsSync(welcomeJournalPath)).toBe(false);
  });

  it('TF-I1-04: relocates active vault to another directory and detects missing vault', async () => {
    const stateDir = await mkdtemp(path.join(os.tmpdir(), 'cadenze-state-'));
    const vaultA = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-a-'));
    const vaultB = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-b-'));
    tempDirs.push(stateDir, vaultA, vaultB);

    const deps = buildDeps(stateDir);

    await createVault({ vaultPath: vaultA, username: 'Uno' }, deps);

    const relocated = await relocateVault({ vaultPath: vaultB }, deps);

    expect(relocated.status.vaultPath).toBe(vaultB);
    const currentStatus = await getVaultStatus(deps.appStatePort, deps.vaultPort);
    expect(currentStatus).toEqual({
      hasVault: true,
      vaultPath: vaultB,
      isValid: true,
    });

    // Borrado externo de vaultB
    await rm(vaultB, { recursive: true, force: true });
    const missingStatus = await getVaultStatus(deps.appStatePort, deps.vaultPort);
    expect(missingStatus.hasVault).toBe(false);
    expect(missingStatus.isValid).toBe(false);
    expect(missingStatus.missingPreviousPath).toBe(vaultB);
  });
});
