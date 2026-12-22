import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import type { HabitDayItem } from '@cadenze/shared';
import { HabitRowComponent } from './habit-row.component';

function makeHabitDayItem(completed: boolean, currentStreak: number): HabitDayItem {
  return {
    habit: {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Lectura',
      modality: 'BOOLEAN',
      recurrence: 'DAILY',
      targetThreshold: 1,
      heatmapRange: 'WEEK',
      archived: false,
      createdAt: '2026-12-01T00:00:00.000Z',
    },
    entry: { day: 22, completed, value: completed ? 1 : 0 },
    monthlyStats: {
      completedDays: currentStreak,
      totalVolume: currentStreak,
      adherenceRate: 50,
      currentStreak,
      maxStreak: currentStreak,
    },
  };
}

describe('HabitRowComponent streak badge & flame', () => {
  it('hides flame and uses transparent background when streak is 0 and incomplete', async () => {
    await TestBed.configureTestingModule({ imports: [HabitRowComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HabitRowComponent);
    fixture.componentRef.setInput('item', makeHabitDayItem(false, 0));
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="habit-streak-flame"]')).toBeNull();
    const badge = el.querySelector('[data-testid="habit-streak-badge"]') as HTMLElement;
    expect(badge.style.backgroundColor).toBe('transparent');
  });

  it('shows flame with transparent background when streak carries over but today is incomplete', async () => {
    await TestBed.configureTestingModule({ imports: [HabitRowComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HabitRowComponent);
    fixture.componentRef.setInput('item', makeHabitDayItem(false, 2));
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="habit-streak-flame"]')).not.toBeNull();
    const badge = el.querySelector('[data-testid="habit-streak-badge"]') as HTMLElement;
    expect(badge.style.backgroundColor).toBe('transparent');
  });

  it('shows flame and blue surface background when completed today', async () => {
    await TestBed.configureTestingModule({ imports: [HabitRowComponent] }).compileComponents();
    const fixture = TestBed.createComponent(HabitRowComponent);
    fixture.componentRef.setInput('item', makeHabitDayItem(true, 1));
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('[data-testid="habit-streak-flame"]')).not.toBeNull();
    const badge = el.querySelector('[data-testid="habit-streak-badge"]') as HTMLElement;
    expect(badge.style.backgroundColor).toBe('var(--surface-aux)');
  });
});
