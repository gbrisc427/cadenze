import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { createDefaultUserConfig } from '@cadenze/shared';
import { USER_CONFIG_GATEWAY } from '../gateways/user-config.gateway';
import { VAULT_GATEWAY, type VaultGateway } from '../gateways/vault.gateway';
import { vaultGuard } from './vault.guard';

describe('vaultGuard (TF-I1-01)', () => {
  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = { url: '/dashboard' } as RouterStateSnapshot;

  function setupTestBed(hasVault: boolean) {
    const vaultGatewayStub: VaultGateway = {
      getStatus: async () => ({
        hasVault,
        vaultPath: hasVault ? '/tmp/cadenze-vault' : null,
        isValid: hasVault,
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
    };

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: VAULT_GATEWAY, useValue: vaultGatewayStub },
        {
          provide: USER_CONFIG_GATEWAY,
          useValue: {
            get: async () => createDefaultUserConfig({ onboardingCompleted: true }),
            update: async () => createDefaultUserConfig({ onboardingCompleted: true }),
          },
        },
      ],
    });
  }

  it('redirects to /welcome when there is no active vault', async () => {
    setupTestBed(false);
    const result = await TestBed.runInInjectionContext(() => vaultGuard(dummyRoute, dummyState));
    const router = TestBed.inject(Router);

    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe('/welcome');
  });

  it('allows navigation when an active valid vault exists', async () => {
    setupTestBed(true);
    const result = await TestBed.runInInjectionContext(() => vaultGuard(dummyRoute, dummyState));
    expect(result).toBe(true);
  });
});
