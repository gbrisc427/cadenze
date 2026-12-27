import { JOURNAL_SECTION_HEADER_REGEX } from '@cadenze/shared';

const SECTION_HEADER_REGEX = JOURNAL_SECTION_HEADER_REGEX;

export interface JournalBlock {
  raw: string;
  kind: 'divider' | 'code' | 'content';
  sectionIndex: number;
}

/**
 * Divide un documento Markdown continuo en bloques editables estilo Obsidian Live Preview:
 * - Cabeceras cronologicas `HH:mm <sep>` (`divider`)
 * - Bloques de codigo cercados con ``` (`code`)
 * - Parrafos, encabezados, listas y citas separados por linea en blanco (`content`)
 */
export function splitMarkdownIntoBlocks(rawMarkdown: string): JournalBlock[] {
  if (!rawMarkdown.trim()) {
    return [];
  }

  const lines = rawMarkdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: JournalBlock[] = [];
  let currentLines: string[] = [];
  let inCodeFence = false;
  let sectionIndex = -1;

  const flushContent = (kind: 'content' | 'code' = 'content') => {
    const joined = currentLines.join('\n').replace(/^\n+|\n+$/g, '');
    if (joined.length > 0) {
      blocks.push({
        raw: joined,
        kind,
        sectionIndex: Math.max(0, sectionIndex),
      });
    }
    currentLines = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      if (!inCodeFence) {
        flushContent('content');
        inCodeFence = true;
        currentLines.push(line);
      } else {
        currentLines.push(line);
        inCodeFence = false;
        flushContent('code');
      }
      continue;
    }

    if (inCodeFence) {
      currentLines.push(line);
      continue;
    }

    if (SECTION_HEADER_REGEX.test(line)) {
      flushContent('content');
      sectionIndex += 1;
      blocks.push({
        raw: line,
        kind: 'divider',
        sectionIndex,
      });
      continue;
    }

    if (trimmed === '') {
      flushContent('content');
      continue;
    }

    currentLines.push(line);
  }

  flushContent(inCodeFence ? 'code' : 'content');
  return blocks;
}

/**
 * Reconstruye el Markdown continuo a partir de sus bloques individuales.
 */
export function joinBlocksToMarkdown(blocks: ReadonlyArray<{ raw: string }>): string {
  const nonEmpty = blocks
    .map((block) => block.raw.replace(/^\r?\n+|\s+$/g, ''))
    .filter((text) => text.length > 0);

  if (nonEmpty.length === 0) {
    return '';
  }

  return `${nonEmpty.join('\n\n')}\n`;
}
