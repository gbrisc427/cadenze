export interface ZipArchiveEntry {
  path: string;
  content: string;
}

export interface ZipArchiverPort {
  archiveFiles(entries: ReadonlyArray<ZipArchiveEntry>): Promise<Uint8Array>;
}
