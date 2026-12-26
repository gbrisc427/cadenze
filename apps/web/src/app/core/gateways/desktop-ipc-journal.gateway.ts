import { Injectable } from '@angular/core';
import {
  DEFAULT_SECTION_SEPARATOR,
  type JournalAddSectionRequest,
  type JournalDayResult,
  type JournalDeleteSectionRequest,
  type JournalExportMdRequest,
  type JournalExportResult,
  type JournalExportZipRequest,
  type JournalSaveRequest,
  type JournalSearchHit,
  type JournalSearchRequest,
  type ReferenceableEntity,
} from '@cadenze/shared';
import type { JournalGateway } from './journal.gateway';

@Injectable()
export class DesktopIpcJournalGateway implements JournalGateway {
  private readonly fallbackDays = new Map<string, string>();

  async getDay(date: string): Promise<JournalDayResult> {
    if (window.cadenzeApi?.journal) {
      return window.cadenzeApi.journal.getDay(date);
    }

    const rawMarkdown = this.fallbackDays.get(date) ?? '';
    return {
      date,
      rawMarkdown,
      sections: [],
      exists: rawMarkdown.length > 0,
      wasRefactored: false,
      updatedAt: rawMarkdown ? new Date().toISOString() : null,
    };
  }

  async saveDay(payload: JournalSaveRequest): Promise<JournalDayResult> {
    if (window.cadenzeApi?.journal) {
      return window.cadenzeApi.journal.saveDay(payload);
    }

    this.fallbackDays.set(payload.date, payload.rawMarkdown);
    return {
      date: payload.date,
      rawMarkdown: payload.rawMarkdown,
      sections: [],
      exists: payload.rawMarkdown.length > 0,
      wasRefactored: false,
      updatedAt: new Date().toISOString(),
    };
  }

  async addSection(payload: JournalAddSectionRequest): Promise<JournalDayResult> {
    if (window.cadenzeApi?.journal) {
      return window.cadenzeApi.journal.addSection(payload);
    }

    const now = new Date();
    const hhmm =
      payload.time ??
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const base = payload.rawMarkdown ?? this.fallbackDays.get(payload.date) ?? '';
    const next = base.trim()
      ? `${base.trimEnd()}\n\n${hhmm} ${DEFAULT_SECTION_SEPARATOR}\n`
      : `${hhmm} ${DEFAULT_SECTION_SEPARATOR}\n`;

    return this.saveDay({ date: payload.date, rawMarkdown: next });
  }

  async deleteSection(payload: JournalDeleteSectionRequest): Promise<JournalDayResult> {
    if (window.cadenzeApi?.journal) {
      return window.cadenzeApi.journal.deleteSection(payload);
    }
    return this.getDay(payload.date);
  }

  async deleteDay(date: string): Promise<void> {
    if (window.cadenzeApi?.journal) {
      await window.cadenzeApi.journal.deleteDay(date);
      return;
    }
    this.fallbackDays.delete(date);
  }

  async listDates(): Promise<string[]> {
    if (window.cadenzeApi?.journal) {
      return window.cadenzeApi.journal.listDates();
    }
    return [...this.fallbackDays.keys()].sort((a, b) => b.localeCompare(a));
  }

  async search(payload: JournalSearchRequest): Promise<JournalSearchHit[]> {
    if (window.cadenzeApi?.journal) {
      return window.cadenzeApi.journal.search(payload);
    }
    return [];
  }

  async exportMd(payload: JournalExportMdRequest): Promise<JournalExportResult> {
    if (window.cadenzeApi?.journal) {
      return window.cadenzeApi.journal.exportMd(payload);
    }
    return { canceled: true, outputPath: null, exportedFiles: 0 };
  }

  async exportZip(payload: JournalExportZipRequest): Promise<JournalExportResult> {
    if (window.cadenzeApi?.journal) {
      return window.cadenzeApi.journal.exportZip(payload);
    }
    return { canceled: true, outputPath: null, exportedFiles: 0 };
  }

  async listReferenceables(): Promise<ReferenceableEntity[]> {
    if (window.cadenzeApi?.journal) {
      return window.cadenzeApi.journal.listReferenceables();
    }
    return [];
  }
}
