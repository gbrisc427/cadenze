import { describe, expect, it } from 'vitest';
import {
  assertJournalDateEditable,
  assertJournalDateNotFuture,
  getTodayDateKey,
} from '../domain/journal/journalDatePolicy';

describe('journalDatePolicy', () => {
  const today = '2026-12-21';

  it('formats local today date key as YYYY-MM-DD', () => {
    const sample = new Date(2026, 11, 21, 9, 5, 0);
    expect(getTodayDateKey(sample)).toBe('2026-12-21');
  });

  it('blocks future dates on read and write', () => {
    expect(() => assertJournalDateNotFuture('2026-12-22', today)).toThrowError(
      /FUTURE_JOURNAL_FORBIDDEN/,
    );
    expect(() => assertJournalDateEditable('2026-12-22', today, true)).toThrowError(
      /FUTURE_JOURNAL_FORBIDDEN/,
    );
  });

  it('locks past dates unless allowPastEdit is explicitly true', () => {
    expect(() => assertJournalDateEditable('2026-12-20', today, false)).toThrowError(
      /PAST_JOURNAL_LOCKED/,
    );
    expect(() => assertJournalDateEditable('2026-12-20', today, true)).not.toThrow();
  });

  it('always allows editing today without permission flag', () => {
    expect(() => assertJournalDateEditable(today, today)).not.toThrow();
  });
});
