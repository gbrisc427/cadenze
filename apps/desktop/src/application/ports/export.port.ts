export interface FileExportPort {
  writeExportFile(outputPath: string, data: string | Uint8Array): Promise<void>;
}
