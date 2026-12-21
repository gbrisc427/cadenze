import {
  JournalExportMdRequestSchema,
  type JournalExportMdRequest,
  type JournalExportResult,
} from '@cadenze/shared';
import type {
  AppStatePort,
  FileExportDialogPort,
  JournalStoragePort,
} from '../../ports';
import { requireActiveVault } from './helpers';

export async function exportJournalMd(
  rawRequest: JournalExportMdRequest,
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
  exportDialog: FileExportDialogPort,
): Promise<JournalExportResult> {
  const request = JournalExportMdRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const rawMarkdown = await journalStorage.readRawDay(vaultRoot, request.date);

  if (rawMarkdown === null) {
    throw new Error(`JOURNAL_DAY_NOT_FOUND: ${request.date}`);
  }

  const outputPath = await exportDialog.saveFileDialog({
    defaultPath: `${request.date}.md`,
    filters: [{ name: 'Markdown', extensions: ['md'] }],
  });

  if (!outputPath) {
    return { canceled: true, outputPath: null, exportedFiles: 0 };
  }

  await exportDialog.writeExportFile(outputPath, rawMarkdown);
  return { canceled: false, outputPath, exportedFiles: 1 };
}
