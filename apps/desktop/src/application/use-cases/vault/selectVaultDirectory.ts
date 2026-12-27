import type { NativeDialogPort } from '../../ports';

export async function selectVaultDirectory(dialogPort: NativeDialogPort): Promise<string | null> {
  return dialogPort.selectVaultDirectory();
}
