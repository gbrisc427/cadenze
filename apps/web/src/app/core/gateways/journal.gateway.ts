import { InjectionToken } from '@angular/core';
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

export interface JournalGateway {
  getDay(date: string): Promise<JournalDayResult>;
  saveDay(payload: JournalSaveRequest): Promise<JournalDayResult>;
  addSection(payload: JournalAddSectionRequest): Promise<JournalDayResult>;
  deleteSection(payload: JournalDeleteSectionRequest): Promise<JournalDayResult>;
  deleteDay(date: string): Promise<void>;
  listDates(): Promise<string[]>;
  search(payload: JournalSearchRequest): Promise<JournalSearchHit[]>;
  exportMd(payload: JournalExportMdRequest): Promise<JournalExportResult>;
  exportZip(payload: JournalExportZipRequest): Promise<JournalExportResult>;
  listReferenceables(): Promise<ReferenceableEntity[]>;
}

export const JOURNAL_GATEWAY = new InjectionToken<JournalGateway>('JOURNAL_GATEWAY');
