import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { VaultStoreService } from '../services/vault-store.service';

/**
 * Redirige a /welcome cuando no existe una boveda activa valida configurada.
 */
export const vaultGuard: CanActivateFn = async () => {
  const vaultStore = inject(VaultStoreService);
  const router = inject(Router);

  const hasVault = await vaultStore.ensureInitialized();
  if (hasVault) {
    return true;
  }

  return router.createUrlTree(['/welcome']);
};
