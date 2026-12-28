import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { createDefaultUserConfig } from '@cadenze/shared';
import { App } from './app';
import { APP_GATEWAY } from './core/gateways/app.gateway';
import { USER_CONFIG_GATEWAY } from './core/gateways/user-config.gateway';
import { VAULT_GATEWAY } from './core/gateways/vault.gateway';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        {
          provide: APP_GATEWAY,
          useValue: {
            ping: async () => ({
              ok: true as const,
              appVersion: '0.1.0-beta.0',
              platform: 'darwin',
              electronVersion: '35.0.0',
              nodeVersion: '22.0.0',
              timestamp: new Date().toISOString(),
            }),
          },
        },
        {
          provide: VAULT_GATEWAY,
          useValue: {
            getStatus: async () => ({ hasVault: false, vaultPath: null, isValid: false }),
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
  });

  it('should create the app shell', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render minimal rail without logo and show language switcher', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('img[alt="CADENZE"]')).toBeNull();
    expect(compiled.textContent?.toLowerCase()).toContain('es');
  });

  it('should hide active-vault chrome and left rail on /welcome', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    fixture.componentInstance.currentUrl.set('/welcome');
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('aside')).toBeNull();
    expect(compiled.querySelector('[data-testid="topbar-search"]')).toBeNull();
    expect(compiled.querySelector('[data-testid="topbar-toggle-left"]')).toBeNull();
    expect(compiled.querySelector('[data-testid="topbar-toggle-right"]')).toBeNull();
  });
});
