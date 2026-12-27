import { Injectable } from '@angular/core';
import {
  DEFAULT_SECTION_SEPARATOR,
  JOURNAL_SECTION_HEADER_REGEX,
  pad2,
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
import type { JournalGateway } from '../journal.gateway';

@Injectable()
export class BrowserMockJournalGateway implements JournalGateway {
  private readonly days = new Map<string, string>();

  async getDay(date: string): Promise<JournalDayResult> {
    const rawMarkdown = this.days.get(date) ?? '';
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
    this.days.set(payload.date, payload.rawMarkdown);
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
    const now = new Date();
    const hhmm = payload.time ?? `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
    const base = payload.rawMarkdown ?? this.days.get(payload.date) ?? '';
    const next = base.trim()
      ? `${base.trimEnd()}\n\n${hhmm} ${DEFAULT_SECTION_SEPARATOR}\n`
      : `${hhmm} ${DEFAULT_SECTION_SEPARATOR}\n`;
    return this.saveDay({ date: payload.date, rawMarkdown: next });
  }

  async deleteSection(payload: JournalDeleteSectionRequest): Promise<JournalDayResult> {
    const raw = this.days.get(payload.date) ?? '';
    const lines = raw.split(/\r?\n/);
    const chunks: string[][] = [];
    for (const line of lines) {
      if (JOURNAL_SECTION_HEADER_REGEX.test(line)) {
        chunks.push([line]);
      } else if (chunks.length > 0) {
        chunks[chunks.length - 1]!.push(line);
      }
    }
    if (payload.sectionIndex >= 0 && payload.sectionIndex < chunks.length) {
      chunks.splice(payload.sectionIndex, 1);
    }
    const next = chunks.map((chunk) => chunk.join('\n')).join('\n').trim();
    return this.saveDay({ date: payload.date, rawMarkdown: next });
  }

  async deleteDay(date: string): Promise<void> {
    this.days.delete(date);
  }

  async listDates(): Promise<string[]> {
    return [...this.days.keys()].sort((a, b) => b.localeCompare(a));
  }

  async search(_payload: JournalSearchRequest): Promise<JournalSearchHit[]> {
    return [];
  }

  async exportMd(_payload: JournalExportMdRequest): Promise<JournalExportResult> {
    return { canceled: true, outputPath: null, exportedFiles: 0 };
  }

  async exportZip(_payload: JournalExportZipRequest): Promise<JournalExportResult> {
    return { canceled: true, outputPath: null, exportedFiles: 0 };
  }

  async listReferenceables(): Promise<ReferenceableEntity[]> {
    return [];
  }
}
