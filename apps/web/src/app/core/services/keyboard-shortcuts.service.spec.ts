import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultUserConfig } from '@cadenze/shared';
import { USER_CONFIG_GATEWAY } from '../gateways/user-config.gateway';
import { VAULT_GATEWAY } from '../gateways/vault.gateway';
import { KeyboardShortcutsService } from './keyboard-shortcuts.service';
import { VaultStoreService } from './vault-store.service';

describe('KeyboardShortcutsService', () => {
  let service: KeyboardShortcutsService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: VAULT_GATEWAY,
          useValue: {
            getStatus: async () => ({
              hasVault: true,
              vaultPath: '/tmp/cadenze',
              isValid: true,
            }),
            selectFolder: async () => null,
            create: async () => {
              throw new Error('unused');
            },
            open: async () => {
              throw new Error('unused');
            },
            relocate: async () => {
              throw new Error('unused');
            },
          },
        },
        {
          provide: USER_CONFIG_GATEWAY,
          useValue: {
            get: async () => createDefaultUserConfig({ onboardingCompleted: true }),
            update: async () => createDefaultUserConfig({ onboardingCompleted: true }),
          },
        },
      ],
    }).compileComponents();

    await TestBed.inject(VaultStoreService).ensureInitialized();
    service = TestBed.inject(KeyboardShortcutsService);
  });

  it('toggles command palette with Cmd/Ctrl+K and closes on Escape', () => {
    service.handleKeydown(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));
    expect(service.commandPaletteOpen()).toBe(true);

    service.handleKeydown(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(service.commandPaletteOpen()).toBe(false);
  });

  it('emits sidebar, inspector and new-section shortcut ticks', () => {
    service.handleKeydown(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true }));
    expect(service.toggleLeftSidebarTick()).toBe(1);

    service.handleKeydown(new KeyboardEvent('keydown', { key: 'i', ctrlKey: true }));
    expect(service.toggleRightInspectorTick()).toBe(1);

    service.handleKeydown(
      new KeyboardEvent('keydown', { key: 'N', ctrlKey: true, shiftKey: true }),
    );
    expect(service.newJournalSectionTick()).toBe(1);
  });
});
