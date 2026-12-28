import {
  JournalExportZipRequestSchema,
  formatLocalDateKey,
  type JournalExportResult,
  type JournalExportZipRequest,
} from '@cadenze/shared';
import { filterDatesByExportRange } from '../../../domain/journal/journalExportRange';
import { buildJournalRelativePath } from '../../../domain/shared/vaultLayout';
import type {
  AppStatePort,
  FileExportPort,
  JournalStoragePort,
  NativeDialogPort,
  ZipArchiveEntry,
  ZipArchiverPort,
} from '../../ports';
import { requireActiveVaultPath } from '../../shared/vaultSession';

export async function exportJournalZip(
  rawRequest: JournalExportZipRequest,
  appStatePort: AppStatePort,
  journalStorage: JournalStoragePort,
  dialogPort: NativeDialogPort,
  fileExportPort: FileExportPort,
  zipArchiver: ZipArchiverPort,
  now: Date = new Date(),
): Promise<JournalExportResult> {
  const request = JournalExportZipRequestSchema.parse(rawRequest);
  const vaultRoot = await requireActiveVaultPath(appStatePort);
  const referenceDate = request.referenceDate ?? formatLocalDateKey(now);

  const allDates = await journalStorage.listJournalDates(vaultRoot);
  const selectedDates = filterDatesByExportRange(allDates, request.range, referenceDate);

  const rawEntries = await Promise.all(
    selectedDates.map(async (date): Promise<ZipArchiveEntry | null> => {
      const rawMarkdown = await journalStorage.readRawDay(vaultRoot, date);
      if (rawMarkdown === null) {
        return null;
      }
      return { path: buildJournalRelativePath(date), content: rawMarkdown };
    }),
  );
  const entries = rawEntries.filter((entry): entry is ZipArchiveEntry => entry !== null);

  const outputPath = await dialogPort.saveFileDialog({
    defaultPath: `cadenze-journals-${request.range}-${referenceDate}.zip`,
    filters: [{ name: 'ZIP Archive', extensions: ['zip'] }],
  });

  if (!outputPath) {
    return { canceled: true, outputPath: null, exportedFiles: 0 };
  }

  const archiveBytes = await zipArchiver.archiveFiles(entries);
  await fileExportPort.writeExportFile(outputPath, archiveBytes);

  return { canceled: false, outputPath, exportedFiles: entries.length };
}
