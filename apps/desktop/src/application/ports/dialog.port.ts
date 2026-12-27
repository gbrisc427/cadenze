export interface SaveFileDialogOptions {
  defaultPath: string;
  filters: Array<{ name: string; extensions: string[] }>;
}

export interface NativeDialogPort {
  selectVaultDirectory(): Promise<string | null>;
  saveFileDialog(options: SaveFileDialogOptions): Promise<string | null>;
}
