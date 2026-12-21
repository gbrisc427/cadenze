import { BrowserWindow, dialog } from 'electron';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type {
  FileExportDialogPort,
  SaveFileDialogOptions,
} from '../../application/ports';

export class FileExportFsAdapter implements FileExportDialogPort {
  async saveFileDialog(options: SaveFileDialogOptions): Promise<string | null> {
    const dialogOptions: Electron.SaveDialogOptions = {
      defaultPath: options.defaultPath,
      filters: options.filters,
    };
    const focusedWindow = BrowserWindow.getFocusedWindow();
    const result = focusedWindow
      ? await dialog.showSaveDialog(focusedWindow, dialogOptions)
      : await dialog.showSaveDialog(dialogOptions);

    if (result.canceled || !result.filePath) {
      return null;
    }

    return result.filePath;
  }

  async writeExportFile(outputPath: string, data: string | Buffer): Promise<void> {
    const resolvedPath = path.resolve(outputPath);
    await mkdir(path.dirname(resolvedPath), { recursive: true });

    const tempPath = `${resolvedPath}.${process.pid}.${Date.now()}.tmp`;
    if (typeof data === 'string') {
      await writeFile(tempPath, data, 'utf8');
    } else {
      await writeFile(tempPath, data);
    }
    await rename(tempPath, resolvedPath);
  }
}
