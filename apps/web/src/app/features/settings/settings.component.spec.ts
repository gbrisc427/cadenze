import { TestBed } from '@angular/core/testing';
import { createDefaultUserConfig, type UserConfig, type UserConfigUpdate } from '@cadenze/shared';
import { USER_CONFIG_GATEWAY, type UserConfigGateway } from '../../core/gateways/user-config.gateway';
import { VAULT_GATEWAY } from '../../core/gateways/vault.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { ThemeAccentService } from '../../core/services/theme-accent.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { SettingsComponent } from './settings.component';

describe('SettingsComponent (TF-I1-03)', () => {
  let storedConfig: UserConfig;

  beforeEach(async () => {
    localStorage.removeItem('cadenze:surface-style');
    localStorage.removeItem('cadenze:glass-intensity');
    storedConfig = createDefaultUserConfig({
      username: 'Gabriel',
      language: 'es',
      onboardingCompleted: true,
    });

    const mockConfigGateway: UserConfigGateway = {
      get: async () => storedConfig,
      update: async (patch: UserConfigUpdate) => {
        storedConfig = {
          ...storedConfig,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        return storedConfig;
      },
    };

    await TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [
        { provide: USER_CONFIG_GATEWAY, useValue: mockConfigGateway },
        {
          provide: VAULT_GATEWAY,
          useValue: {
            getStatus: async () => ({
              hasVault: true,
              vaultPath: '/tmp/cadenze-vault',
              isValid: true,
            }),
            selectFolder: async () => '/tmp/cadenze-vault-new',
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
      ],
    }).compileComponents();

    const store = TestBed.inject(UserConfigStoreService);
    await store.load();
  });

  it('updates username, language, --accent-color and sectionSeparator in real time', async () => {
    const fixture = TestBed.createComponent(SettingsComponent);
    const component = fixture.componentInstance;
    const i18n = TestBed.inject(I18nService);
    const themeAccent = TestBed.inject(ThemeAccentService);
    fixture.detectChanges();

    component.usernameDraft = 'Gabo';
    await component.saveUsername();
    expect(storedConfig.username).toBe('Gabo');

    await component.selectLanguage('en');
    expect(i18n.language()).toBe('en');
    expect(storedConfig.language).toBe('en');

    await component.selectAccentColor('#6BBF9B');
    expect(themeAccent.accentColor()).toBe('#6BBF9B');
    expect(document.documentElement.style.getPropertyValue('--accent-color')).toBe('#6BBF9B');

    await component.applySeparator('+=+=+');
    expect(storedConfig.sectionSeparator).toBe('+=+=+');

    await component.selectJournalFont('mono');
    expect(storedConfig.journalFont).toBe('mono');
    expect(document.documentElement.style.getPropertyValue('--journal-font')).toBe('var(--font-mono)');

    await component.selectSurfaceStyle('solid');
    expect(storedConfig.surfaceStyle).toBe('solid');
    expect(storedConfig.glassIntensity).toBe(0);
    expect(document.documentElement.dataset['surface']).toBe('solid');
    expect(document.documentElement.style.getPropertyValue('--glass-level')).toBe('0.00');

    component.onGlassIntensityInput(100);
    expect(document.documentElement.dataset['surface']).toBe('glass');
    expect(document.documentElement.style.getPropertyValue('--glass-level')).toBe('1.00');

    await component.selectSurfaceStyle('glass');
    expect(storedConfig.surfaceStyle).toBe('glass');
    expect(storedConfig.glassIntensity).toBe(70);
    expect(document.documentElement.dataset['surface']).toBe('glass');
    expect(document.documentElement.style.getPropertyValue('--glass-level')).toBe('0.70');

    await component.toggleSoundEffects();
    expect(storedConfig.soundEffectsEnabled).toBe(false);
    await component.commitSoundVolume(40);
    expect(storedConfig.soundVolume).toBe(40);
  });

  it('adjusts glassIntensity progressively via slider DOM events and survives legacy IPC responses', async () => {
    const gateway = TestBed.inject(USER_CONFIG_GATEWAY);
    const originalUpdate = gateway.update.bind(gateway);
    gateway.update = async (patch: UserConfigUpdate) => {
      const result = await originalUpdate(patch);
      // Simulate an older Electron main process stripping surfaceStyle/glassIntensity
      const {
        surfaceStyle: _strippedStyle,
        glassIntensity: _strippedIntensity,
        ...legacyResult
      } = result;
      return legacyResult as UserConfig;
    };

    const fixture = TestBed.createComponent(SettingsComponent);
    const themeAccent = TestBed.inject(ThemeAccentService);
    fixture.detectChanges();

    const slider = fixture.nativeElement.querySelector(
      '[data-testid="settings-glass-slider"]',
    ) as HTMLInputElement;
    expect(slider).not.toBeNull();

    slider.value = '85';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(themeAccent.glassIntensity()).toBe(85);
    expect(document.documentElement.style.getPropertyValue('--glass-level')).toBe('0.85');
    expect(document.documentElement.dataset['surface']).toBe('glass');

    slider.value = '0';
    slider.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(themeAccent.glassIntensity()).toBe(0);
    expect(themeAccent.surfaceStyle()).toBe('solid');
    expect(document.documentElement.dataset['surface']).toBe('solid');
    expect(document.documentElement.style.getPropertyValue('--glass-level')).toBe('0.00');
  });
});
