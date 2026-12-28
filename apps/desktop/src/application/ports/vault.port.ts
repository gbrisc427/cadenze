export interface VaultPort {
  directoryExists(dirPath: string): Promise<boolean>;
  ensureVaultStructure(vaultRoot: string): Promise<void>;
}
