import type { FileExportPort } from '../../application/ports';
import { atomicWriteAbsolutePath } from './atomicWrite';

export class FileExportFsAdapter implements FileExportPort {
  async writeExportFile(outputPath: string, data: string | Uint8Array): Promise<void> {
    await atomicWriteAbsolutePath(outputPath, data);
  }
}
