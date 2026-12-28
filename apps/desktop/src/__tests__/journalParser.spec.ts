import { describe, expect, it } from 'vitest';
import { MAX_JOURNAL_BYTES } from '@cadenze/shared';
import {
  appendJournalSection,
  assertJournalSizeLimit,
  deleteJournalSection,
  parseContinuousJournal,
} from '../domain/journal/continuousJournalParser';

describe('continuousJournalParser (Nivel 1)', () => {
  it('parses multiple continuous sections, headings, #tags and entity wikilinks', () => {
    const habitId = '11111111-1111-4111-8111-111111111111';
    const stateId = '22222222-2222-4222-8222-222222222222';
    const goalId = '33333333-3333-4333-8333-333333333333';

    const raw = [
      '09:15 _______________________________________________________________',
      '# Mañana enfocada',
      `Buen inicio #energia #rutina con [[habit:${habitId}|Leer]] y [[state:${stateId}|Ánimo]].`,
      '',
      '21:40 ---------------------------------------------------------------',
      '## Cierre del día',
      `Avance en [[goal:${goalId}|Lanzar BETA]]. #cierre`,
    ].join('\n');

    const parsed = parseContinuousJournal(raw);
    expect(parsed.wasRefactored).toBe(false);
    expect(parsed.sections).toHaveLength(2);

    expect(parsed.sections[0]?.time).toBe('09:15');
    expect(parsed.sections[0]?.title).toBe('Mañana enfocada');
    expect(parsed.sections[0]?.tags).toEqual(['energia', 'rutina']);
    expect(parsed.sections[0]?.linkedHabitIds).toEqual([habitId]);
    expect(parsed.sections[0]?.linkedStateIds).toEqual([stateId]);

    expect(parsed.sections[1]?.time).toBe('21:40');
    expect(parsed.sections[1]?.title).toBe('Cierre del día');
    expect(parsed.sections[1]?.tags).toEqual(['cierre']);
    expect(parsed.sections[1]?.linkedGoalIds).toEqual([goalId]);
  });

  it('TF-I2-03: drops text above the first separator and keeps tail under the last section', () => {
    const raw = [
      'Texto externo no valido encima del primer separador',
      'otra linea huerfana',
      '10:00 _____',
      '# Primera',
      'Contenido 1',
      '18:30 _____',
      '# Segunda',
      'Contenido 2',
      'Cola agregada externamente al final',
    ].join('\n');

    const parsed = parseContinuousJournal(raw);
    expect(parsed.wasRefactored).toBe(true);
    expect(parsed.droppedPrefixText).toContain('Texto externo no valido');
    expect(parsed.normalizedMarkdown).not.toContain('Texto externo no valido');
    expect(parsed.sections).toHaveLength(2);
    expect(parsed.sections[1]?.body).toContain('Cola agregada externamente al final');
  });

  it('TF-I2-04: rejects documents exceeding 2 MiB UTF-8', () => {
    const oversized = 'a'.repeat(MAX_JOURNAL_BYTES + 1);
    expect(() => assertJournalSizeLimit(oversized)).toThrowError('MAX_FILE_SIZE_EXCEEDED');
    expect(() => parseContinuousJournal(oversized)).toThrowError('MAX_FILE_SIZE_EXCEEDED');
  });

  it('appends and deletes individual sections without affecting siblings', () => {
    const first = appendJournalSection('', '08:00', '---', '# Inicio');
    const second = appendJournalSection(first, '12:30', '---', '# Mediodía');
    const third = appendJournalSection(second, '20:00', '---', '# Noche');

    const afterDelete = deleteJournalSection(third, 1);
    const parsed = parseContinuousJournal(afterDelete);

    expect(parsed.sections).toHaveLength(2);
    expect(parsed.sections[0]?.title).toBe('Inicio');
    expect(parsed.sections[1]?.title).toBe('Noche');
  });
});
