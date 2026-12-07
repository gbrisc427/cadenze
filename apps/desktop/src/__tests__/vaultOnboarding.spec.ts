import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createVault } from '../application/use-cases/vault/createVault';
import { getVaultStatus } from '../application/use-cases/vault/getVaultStatus';
import { openVault } from '../application/use-cases/vault/openVault';
import { relocateVault } from '../application/use-cases/vault/relocateVault';
import { AppStateFsAdapter } from '../infrastructure/fs-adapters/appStateFsAdapter';
import { ConfigFsAdapter } from '../infrastructure/fs-adapters/configFsAdapter';
import { OnboardingSeedFsAdapter } from '../infrastructure/fs-adapters/onboardingSeedFsAdapter';
import { VaultFsAdapter } from '../infrastructure/fs-adapters/vaultFsAdapter';

describe('Vault lifecycle, idempotent Onboarding & Relocation (TF-I1-02, TF-I1-04)', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  it('TF-I1-02: seeds welcome note, sample habit and sample state once and never regenerates after deletion', async () => {
    const stateDir = await mkdtemp(path.join(os.tmpdir(), 'cadenze-state-'));
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-'));
    tempDirs.push(stateDir, vaultRoot);

    const appStatePort = new AppStateFsAdapter(stateDir);
    const vaultPort = new VaultFsAdapter();
    const configPort = new ConfigFsAdapter();
    const onboardingSeedPort = new OnboardingSeedFsAdapter();

    const fixedDate = new Date('2026-12-07T10:30:00.000Z');
    const created = await createVault(
      { vaultPath: vaultRoot, username: 'Gabriel', language: 'es' },
      { appStatePort, vaultPort, configPort, onboardingSeedPort },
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

    // Simular borrado de la nota de bienvenida por el usuario
    await rm(welcomeJournalPath);
    expect(existsSync(welcomeJournalPath)).toBe(false);

    // Reabrir boveda NO debe regenerar los datos de onboarding
    const reopened = await openVault(
      { vaultPath: vaultRoot },
      { appStatePort, vaultPort, configPort, onboardingSeedPort },
      fixedDate,
    );
    expect(reopened.config.onboardingCompleted).toBe(true);
    expect(existsSync(welcomeJournalPath)).toBe(false);
  });

  it('TF-I1-04: relocates active vault to another directory and detects missing vault', async () => {
    const stateDir = await mkdtemp(path.join(os.tmpdir(), 'cadenze-state-'));
    const vaultA = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-a-'));
    const vaultB = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-b-'));
    tempDirs.push(stateDir, vaultA, vaultB);

    const appStatePort = new AppStateFsAdapter(stateDir);
    const vaultPort = new VaultFsAdapter();
    const configPort = new ConfigFsAdapter();
    const onboardingSeedPort = new OnboardingSeedFsAdapter();

    await createVault(
      { vaultPath: vaultA, username: 'Uno' },
      { appStatePort, vaultPort, configPort, onboardingSeedPort },
    );

    const relocated = await relocateVault(
      { vaultPath: vaultB },
      { appStatePort, vaultPort, configPort, onboardingSeedPort },
    );

    expect(relocated.status.vaultPath).toBe(vaultB);
    const currentStatus = await getVaultStatus(appStatePort, vaultPort);
    expect(currentStatus).toEqual({
      hasVault: true,
      vaultPath: vaultB,
      isValid: true,
    });

    // Borrado externo de vaultB
    await rm(vaultB, { recursive: true, force: true });
    const missingStatus = await getVaultStatus(appStatePort, vaultPort);
    expect(missingStatus.hasVault).toBe(false);
    expect(missingStatus.isValid).toBe(false);
    expect(missingStatus.missingPreviousPath).toBe(vaultB);
  });
});
