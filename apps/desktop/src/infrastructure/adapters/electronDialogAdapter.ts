import { BrowserWindow, dialog } from 'electron';
import type { NativeDialogPort, SaveFileDialogOptions } from '../../application/ports';

export class ElectronDialogAdapter implements NativeDialogPort {
  async selectVaultDirectory(): Promise<string | null> {
    const focused = BrowserWindow.getFocusedWindow();
    const options: Electron.OpenDialogOptions = {
      properties: ['openDirectory', 'createDirectory'],
    };
    const result = focused
      ? await dialog.showOpenDialog(focused, options)
      : await dialog.showOpenDialog(options);

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    return result.filePaths[0] ?? null;
  }

  async saveFileDialog(options: SaveFileDialogOptions): Promise<string | null> {
    const focused = BrowserWindow.getFocusedWindow();
    const dialogOptions: Electron.SaveDialogOptions = {
      defaultPath: options.defaultPath,
      filters: options.filters,
    };
    const result = focused
      ? await dialog.showSaveDialog(focused, dialogOptions)
      : await dialog.showSaveDialog(dialogOptions);

    if (result.canceled || !result.filePath) {
      return null;
    }

    return result.filePath;
  }
}
