import type {
  JournalSearchHit,
  JournalSearchMatchType,
  JournalSearchRequest,
} from '@cadenze/shared';
import { parseContinuousJournal } from './continuousJournalParser';

export interface SearchableJournalDay {
  date: string;
  rawMarkdown: string;
}

const SNIPPET_RADIUS = 70;

function buildSnippet(text: string, queryLower: string): string {
  const singleLine = text.replace(/\s+/g, ' ').trim();
  if (!singleLine) {
    return '';
  }

  const idx = queryLower ? singleLine.toLowerCase().indexOf(queryLower) : -1;
  if (idx === -1) {
    return singleLine.length > 140 ? `${singleLine.slice(0, 137)}...` : singleLine;
  }

  const start = Math.max(0, idx - SNIPPET_RADIUS);
  const end = Math.min(singleLine.length, idx + queryLower.length + SNIPPET_RADIUS);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < singleLine.length ? '...' : '';
  return `${prefix}${singleLine.slice(start, end)}${suffix}`;
}

/**
 * Busca en un conjunto de diarios diarios clasificando coincidencias por encabezado, #etiqueta y texto libre.
 */
export function searchParsedSections(
  days: ReadonlyArray<SearchableJournalDay>,
  request: JournalSearchRequest,
): JournalSearchHit[] {
  const trimmed = request.query.trim();
  if (!trimmed) {
    return [];
  }

  const rawLower = trimmed.toLowerCase();
  const normalizedTagQuery = rawLower.startsWith('#') ? rawLower.slice(1) : rawLower;
  const mode = request.mode;
  const hits: JournalSearchHit[] = [];

  for (const day of days) {
    const parsed = parseContinuousJournal(day.rawMarkdown);

    for (const section of parsed.sections) {
      const matchedBy: JournalSearchMatchType[] = [];

      const headingMatch =
        (mode === 'all' || mode === 'heading') &&
        (section.title.toLowerCase().includes(rawLower) ||
          section.headings.some((heading) => heading.toLowerCase().includes(rawLower)));
      if (headingMatch) {
        matchedBy.push('heading');
      }

      const tagMatch =
        (mode === 'all' || mode === 'tag') &&
        normalizedTagQuery.length > 0 &&
        section.tags.some((tag) => tag.includes(normalizedTagQuery));
      if (tagMatch) {
        matchedBy.push('tag');
      }

      const textMatch =
        (mode === 'all' || mode === 'text') && section.body.toLowerCase().includes(rawLower);
      if (textMatch) {
        matchedBy.push('text');
      }

      if (matchedBy.length === 0) {
        continue;
      }

      hits.push({
        date: day.date,
        sectionIndex: section.index,
        time: section.time,
        title: section.title,
        snippet: buildSnippet(section.body, rawLower),
        matchedBy,
        tags: section.tags,
      });
    }
  }

  return hits.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.sectionIndex - a.sectionIndex;
  });
}
