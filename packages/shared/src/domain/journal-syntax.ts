/**
 * Expresiones regulares canónicas del formato de Journal continuo Markdown.
 * Usar siempre una nueva instancia `RegExp` cuando se empleen flags globales con `.exec()`.
 */
export const JOURNAL_SECTION_HEADER_REGEX = /^([01]\d|2[0-3]):([0-5]\d)\s+(\S.*)$/;
export const JOURNAL_HEADING_REGEX = /^#{1,6}\s+(.+)$/;
export const JOURNAL_TAG_SOURCE = '(?:^|\\s)#([\\p{L}\\p{N}_-]+)';
export const JOURNAL_WIKILINK_SOURCE =
  '\\[\\[(habit|state|goal):([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})\\|([^\\]\\r\\n]+)\\]\\]';

export function createJournalTagRegex(): RegExp {
  return new RegExp(JOURNAL_TAG_SOURCE, 'gu');
}

export function createJournalWikilinkRegex(): RegExp {
  return new RegExp(JOURNAL_WIKILINK_SOURCE, 'g');
}
