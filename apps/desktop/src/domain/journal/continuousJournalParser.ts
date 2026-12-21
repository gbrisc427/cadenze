import { MAX_JOURNAL_BYTES } from '@cadenze/shared';

const SECTION_HEADER_REGEX = /^([01]\d|2[0-3]):([0-5]\d)\s+(\S.*)$/;
const INLINE_TAG_REGEX = /(?:^|[\s(])#([a-zA-Z0-9áéíóúÁÉÍÓÚñÑüÜ_-]+)/g;
const WIKILINK_REGEX =
  /\[\[(habit|state|goal):([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})(?:\|[^\]]*)?\]\]/g;
const HEADING_LINE_REGEX = /^#{1,6}\s+(.+)$/;

const UTF8_ENCODER = new TextEncoder();

export interface ParsedJournalSection {
  index: number;
  time: string;
  separator: string;
  headerLine: string;
  body: string;
  title: string;
  headings: string[];
  tags: string[];
  linkedHabitIds: string[];
  linkedStateIds: string[];
  linkedGoalIds: string[];
  charCount: number;
}

export interface ParsedContinuousJournal {
  sections: ParsedJournalSection[];
  normalizedMarkdown: string;
  wasRefactored: boolean;
  droppedPrefixText: string;
}

/**
 * Lanza `MAX_FILE_SIZE_EXCEEDED` si el texto UTF-8 excede el limite de 2 MiB (RNF-04).
 */
export function assertJournalSizeLimit(rawMarkdown: string): void {
  const bytes = UTF8_ENCODER.encode(rawMarkdown).byteLength;
  if (bytes > MAX_JOURNAL_BYTES) {
    throw new Error('MAX_FILE_SIZE_EXCEEDED');
  }
}

export function formatTimeHHmm(date: Date = new Date()): string {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function extractTagsFromBody(body: string): string[] {
  const tags = new Set<string>();
  const lines = body.split(/\r?\n/);

  for (const line of lines) {
    // Ignore markdown ATX headings like "# Title" so headings are not treated as tags.
    if (/^\s*#{1,6}\s/.test(line)) {
      continue;
    }

    INLINE_TAG_REGEX.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = INLINE_TAG_REGEX.exec(line)) !== null) {
      if (match[1]) {
        tags.add(match[1].toLowerCase());
      }
    }
  }

  return [...tags];
}

export function extractEntityLinksFromBody(body: string): {
  linkedHabitIds: string[];
  linkedStateIds: string[];
  linkedGoalIds: string[];
} {
  const habits = new Set<string>();
  const states = new Set<string>();
  const goals = new Set<string>();

  WIKILINK_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = WIKILINK_REGEX.exec(body)) !== null) {
    const kind = match[1];
    const id = match[2];
    if (!id) continue;

    if (kind === 'habit') habits.add(id);
    else if (kind === 'state') states.add(id);
    else if (kind === 'goal') goals.add(id);
  }

  return {
    linkedHabitIds: [...habits],
    linkedStateIds: [...states],
    linkedGoalIds: [...goals],
  };
}

function extractHeadingsAndTitle(body: string, time: string): {
  headings: string[];
  title: string;
} {
  const headings: string[] = [];
  let firstNonEmptyLine = '';

  for (const rawLine of body.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (!firstNonEmptyLine) {
      firstNonEmptyLine = trimmed;
    }

    const headingMatch = trimmed.match(HEADING_LINE_REGEX);
    if (headingMatch?.[1]) {
      headings.push(headingMatch[1].trim());
    }
  }

  const candidate = headings[0] ?? firstNonEmptyLine;
  const cleaned = candidate.replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return { headings, title: time };
  }

  return {
    headings,
    title: cleaned.length > 80 ? `${cleaned.slice(0, 77)}...` : cleaned,
  };
}

export function serializeContinuousJournal(
  sections: ReadonlyArray<{ headerLine: string; body: string }>,
): string {
  if (sections.length === 0) {
    return '';
  }

  const chunks = sections.map((section) => {
    const trimmedBody = section.body.replace(/^\r?\n/, '').replace(/\s+$/, '');
    return trimmedBody ? `${section.headerLine}\n${trimmedBody}` : section.headerLine;
  });

  return `${chunks.join('\n\n')}\n`;
}

/**
 * Parsea un documento Markdown continuo dividido por lineas `HH:mm <separador>`.
 * - Cualquier texto previo al primer separador se descarta/suprime y marca `wasRefactored: true`.
 * - Cualquier texto posterior al ultimo separador pertenece a la ultima seccion.
 */
export function parseContinuousJournal(rawMarkdown: string): ParsedContinuousJournal {
  assertJournalSizeLimit(rawMarkdown);

  const normalizedLines = rawMarkdown.replace(/\r\n/g, '\n').split('\n');
  const prefixLines: string[] = [];
  const rawSections: Array<{
    time: string;
    separator: string;
    headerLine: string;
    bodyLines: string[];
  }> = [];

  for (const line of normalizedLines) {
    const headerMatch = line.match(SECTION_HEADER_REGEX);
    if (headerMatch) {
      const time = `${headerMatch[1]}:${headerMatch[2]}`;
      const separator = headerMatch[3] ?? '';
      rawSections.push({
        time,
        separator,
        headerLine: line,
        bodyLines: [],
      });
      continue;
    }

    const currentSection = rawSections[rawSections.length - 1];
    if (!currentSection) {
      prefixLines.push(line);
      continue;
    }

    currentSection.bodyLines.push(line);
  }

  const droppedPrefixText = prefixLines.join('\n').trim();
  const wasRefactored = droppedPrefixText.length > 0;

  const sections: ParsedJournalSection[] = rawSections.map((raw, index) => {
    const body = raw.bodyLines.join('\n').replace(/^\n+/, '').replace(/\s+$/, '');
    const { headings, title } = extractHeadingsAndTitle(body, raw.time);
    const tags = extractTagsFromBody(body);
    const links = extractEntityLinksFromBody(body);

    return {
      index,
      time: raw.time,
      separator: raw.separator,
      headerLine: raw.headerLine,
      body,
      title,
      headings,
      tags,
      linkedHabitIds: links.linkedHabitIds,
      linkedStateIds: links.linkedStateIds,
      linkedGoalIds: links.linkedGoalIds,
      charCount: body.length,
    };
  });

  const normalizedMarkdown = serializeContinuousJournal(sections);

  return {
    sections,
    normalizedMarkdown,
    wasRefactored,
    droppedPrefixText,
  };
}

export function appendJournalSection(
  rawMarkdown: string,
  time: string,
  separator: string,
  initialBody = '',
): string {
  const parsed = parseContinuousJournal(rawMarkdown);
  const headerLine = `${time} ${separator.trim()}`;
  const nextSections = [
    ...parsed.sections.map((section) => ({
      headerLine: section.headerLine,
      body: section.body,
    })),
    {
      headerLine,
      body: initialBody,
    },
  ];

  const serialized = serializeContinuousJournal(nextSections);
  assertJournalSizeLimit(serialized);
  return serialized;
}

export function deleteJournalSection(rawMarkdown: string, sectionIndex: number): string {
  const parsed = parseContinuousJournal(rawMarkdown);
  if (sectionIndex < 0 || sectionIndex >= parsed.sections.length) {
    throw new Error(`JOURNAL_SECTION_NOT_FOUND: ${sectionIndex}`);
  }

  const remaining = parsed.sections
    .filter((_, index) => index !== sectionIndex)
    .map((section) => ({
      headerLine: section.headerLine,
      body: section.body,
    }));

  return serializeContinuousJournal(remaining);
}
