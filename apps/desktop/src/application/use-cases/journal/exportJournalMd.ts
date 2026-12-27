import {
  JournalExportMdRequestSchema,
  type JournalExportMdRequest,
  type JournalExportResult,
} from '@cadenze/shared';
import type {
  AppStatePort,
  FileExportPort,
  JournalStoragePort,
  NativeDialogPort,
} from '../../ports';
import { requireActiveVaultPath } from '../../shared/vaultSession';

export async function exportJournalMd(
  rawRequest: JournalExportMdRequest,
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
  dialogPort: NativeDialogPort,
  fileExportPort: FileExportPort,
): Promise<JournalExportResult> {
  const request = JournalExportMdRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const rawMarkdown = await journalStorage.readRawDay(vaultRoot, request.date);

  if (rawMarkdown === null) {
    throw new Error(`JOURNAL_DAY_NOT_FOUND: ${request.date}`);
  }

  const outputPath = await dialogPort.saveFileDialog({
    defaultPath: `${request.date}.md`,
    filters: [{ name: 'Markdown', extensions: ['md'] }],
  });

  if (!outputPath) {
    return { canceled: true, outputPath: null, exportedFiles: 0 };
  }

  await fileExportPort.writeExportFile(outputPath, rawMarkdown);
  return { canceled: false, outputPath, exportedFiles: 1 };
}
