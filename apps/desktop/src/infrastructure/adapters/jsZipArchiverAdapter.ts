import JSZip from 'jszip';
import type { ZipArchiveEntry, ZipArchiverPort } from '../../application/ports';

export class JsZipArchiverAdapter implements ZipArchiverPort {
  async archiveFiles(entries: ReadonlyArray<ZipArchiveEntry>): Promise<Uint8Array> {
    const zip = new JSZip();
    for (const entry of entries) {
      zip.file(entry.path, entry.content);
    }
    return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  }
}
