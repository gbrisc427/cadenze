import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { createDefaultUserConfig } from '@cadenze/shared';
import { USER_CONFIG_GATEWAY } from '../../core/gateways/user-config.gateway';
import { VAULT_GATEWAY } from '../../core/gateways/vault.gateway';
import { WelcomeComponent } from './welcome.component';

describe('WelcomeComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WelcomeComponent],
      providers: [
        provideRouter([]),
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

  it('renders ASCII wake logo and backdrop without filler footer, IPC status or language buttons', async () => {
    const fixture = TestBed.createComponent(WelcomeComponent);
    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-ascii-wake-logo')).not.toBeNull();
    expect(el.querySelector('app-ascii-backdrop')).not.toBeNull();
    expect(el.querySelector('footer')).toBeNull();

    const text = (el.textContent ?? '').toLowerCase();
    expect(text).not.toContain('ipc');
    expect(text).not.toContain('motor local');

    const buttons = Array.from(el.querySelectorAll('button')).map((btn) =>
      (btn.textContent ?? '').trim().toLowerCase(),
    );
    expect(buttons).not.toContain('es');
    expect(buttons).not.toContain('en');
    expect(el.querySelector('input[type="text"]')).not.toBeNull();
    expect(buttons.length).toBe(2);
  });
});
