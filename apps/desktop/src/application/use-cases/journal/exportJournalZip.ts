import JSZip from 'jszip';
import {
  JournalExportZipRequestSchema,
  type JournalExportResult,
  type JournalExportZipRequest,
} from '@cadenze/shared';
import { filterDatesByExportRange } from '../../../domain/journal/journalExportRange';
import type {
  AppStatePort,
  FileExportDialogPort,
  JournalStoragePort,
} from '../../ports';
import { buildJournalRelativePath, requireActiveVault } from './helpers';

function formatTodayKey(date: Date): string {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function exportJournalZip(
  rawRequest: JournalExportZipRequest,
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
  exportDialog: FileExportDialogPort,
  now: Date = new Date(),
): Promise<JournalExportResult> {
  const request = JournalExportZipRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVault(appStatePort);
  const referenceDate = request.referenceDate ?? formatTodayKey(now);

  const allDates = await journalStorage.listJournalDates(vaultRoot);
  const selectedDates = filterDatesByExportRange(allDates, request.range, referenceDate);

  const zip = new JSZip();
  let exportedFiles = 0;

  for (const date of selectedDates) {
    const rawMarkdown = await journalStorage.readRawDay(vaultRoot, date);
    if (rawMarkdown === null) continue;
    zip.file(buildJournalRelativePath(date), rawMarkdown);
    exportedFiles += 1;
  }

  const outputPath = await exportDialog.saveFileDialog({
    defaultPath: `cadenze-journals-${request.range}-${referenceDate}.zip`,
    filters: [{ name: 'ZIP Archive', extensions: ['zip'] }],
  });

  if (!outputPath) {
    return { canceled: true, outputPath: null, exportedFiles: 0 };
  }

  const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  await exportDialog.writeExportFile(outputPath, buffer);

  return { canceled: false, outputPath, exportedFiles };
}
