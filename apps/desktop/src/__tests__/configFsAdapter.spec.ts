import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { BRAND_COLORS, DEFAULT_SECTION_SEPARATOR, createDefaultUserConfig } from '@cadenze/shared';
import { updateUserConfig } from '../application/use-cases/user/updateUserConfig';
import { AppStateFsAdapter } from '../infrastructure/fs-adapters/appStateFsAdapter';
import { ConfigFsAdapter } from '../infrastructure/fs-adapters/configFsAdapter';

describe('ConfigFsAdapter & UserConfig use-cases', () => {
  const tempDirs: string[] = [];

  afterEach(async () => {
    await Promise.all(tempDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
  });

  it('persists and reads .cadenze/config.json atomically with brand defaults', async () => {
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-cfg-'));
    tempDirs.push(vaultRoot);

    const adapter = new ConfigFsAdapter();
    expect(await adapter.readConfig(vaultRoot)).toBeNull();

    const defaults = createDefaultUserConfig({ username: 'Gabriel', onboardingCompleted: true });
    await adapter.writeConfig(vaultRoot, defaults);

    const readBack = await adapter.readConfig(vaultRoot);
    expect(readBack).not.toBeNull();
    expect(readBack?.accentColor).toBe(BRAND_COLORS.accentDefault);
    expect(readBack?.surfaceStyle).toBe('glass');
    expect(readBack?.glassIntensity).toBe(70);
    expect(readBack?.language).toBe('es');
    expect(readBack?.sectionSeparator).toBe(DEFAULT_SECTION_SEPARATOR);
    expect(readBack?.soundEffectsEnabled).toBe(true);
    expect(readBack?.soundVolume).toBe(65);
  });

  it('updates user preferences partially and rejects invalid accent colors', async () => {
    const stateDir = await mkdtemp(path.join(os.tmpdir(), 'cadenze-state-'));
    const vaultRoot = await mkdtemp(path.join(os.tmpdir(), 'cadenze-vault-'));
    tempDirs.push(stateDir, vaultRoot);

    const appStatePort = new AppStateFsAdapter(stateDir);
    const configPort = new ConfigFsAdapter();
    await appStatePort.writeState({ activeVaultPath: vaultRoot });
    await configPort.writeConfig(
      vaultRoot,
      createDefaultUserConfig({ username: 'Gabriel', onboardingCompleted: true }),
    );

    const updated = await updateUserConfig(
      {
        username: 'Gabo',
        language: 'en',
        surfaceStyle: 'solid',
        glassIntensity: 0,
        accentColor: '#6BBF9B',
        sectionSeparator: '---',
      },
      appStatePort,
      configPort,
    );

    expect(updated.username).toBe('Gabo');
    expect(updated.language).toBe('en');
    expect(updated.surfaceStyle).toBe('solid');
    expect(updated.glassIntensity).toBe(0);
    expect(updated.accentColor).toBe('#6BBF9B');
    expect(updated.sectionSeparator).toBe('---');

    const maxGlass = await updateUserConfig(
      { surfaceStyle: 'glass', glassIntensity: 100 },
      appStatePort,
      configPort,
    );
    expect(maxGlass.glassIntensity).toBe(100);

    await expect(
      updateUserConfig({ accentColor: 'not-a-hex' }, appStatePort, configPort),
    ).rejects.toThrow();

    await expect(
      updateUserConfig({ surfaceStyle: 'neon' as never }, appStatePort, configPort),
    ).rejects.toThrow();

    await expect(
      updateUserConfig({ glassIntensity: -1 }, appStatePort, configPort),
    ).rejects.toThrow();

    await expect(
      updateUserConfig({ glassIntensity: 101 }, appStatePort, configPort),
    ).rejects.toThrow();

    const muted = await updateUserConfig(
      { soundEffectsEnabled: false, soundVolume: 30 },
      appStatePort,
      configPort,
    );
    expect(muted.soundEffectsEnabled).toBe(false);
    expect(muted.soundVolume).toBe(30);

    await expect(
      updateUserConfig({ soundVolume: 120 }, appStatePort, configPort),
    ).rejects.toThrow();
  });
});
