import { Injectable } from '@angular/core';
import type {
  JournalAddSectionRequest,
  JournalDayResult,
  JournalDeleteSectionRequest,
  JournalExportMdRequest,
  JournalExportResult,
  JournalExportZipRequest,
  JournalSaveRequest,
  JournalSearchHit,
  JournalSearchRequest,
  ReferenceableEntity,
} from '@cadenze/shared';
import { requireIpcNamespace } from './ipc-bridge.helper';
import type { JournalGateway } from './journal.gateway';

@Injectable()
export class DesktopIpcJournalGateway implements JournalGateway {
  private get journal() {
    return requireIpcNamespace('journal', 'Journal');
  }

  getDay(date: string): Promise<JournalDayResult> {
    return this.journal.getDay(date);
  }

  saveDay(payload: JournalSaveRequest): Promise<JournalDayResult> {
    return this.journal.saveDay(payload);
  }

  addSection(payload: JournalAddSectionRequest): Promise<JournalDayResult> {
    return this.journal.addSection(payload);
  }

  deleteSection(payload: JournalDeleteSectionRequest): Promise<JournalDayResult> {
    return this.journal.deleteSection(payload);
  }

  deleteDay(date: string): Promise<void> {
    return this.journal.deleteDay(date);
  }

  listDates(): Promise<string[]> {
    return this.journal.listDates();
  }

  search(payload: JournalSearchRequest): Promise<JournalSearchHit[]> {
    return this.journal.search(payload);
  }

  exportMd(payload: JournalExportMdRequest): Promise<JournalExportResult> {
    return this.journal.exportMd(payload);
  }

  exportZip(payload: JournalExportZipRequest): Promise<JournalExportResult> {
    return this.journal.exportZip(payload);
  }

  listReferenceables(): Promise<ReferenceableEntity[]> {
    return this.journal.listReferenceables();
  }
}
