import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GoalDefinition, HabitDefinition, StateDefinition } from '@cadenze/shared';
import { GoalDeleteModalComponent } from '../../features/goals/goal-delete-modal.component';
import { HabitDeleteModalComponent } from '../../features/habits/habit-delete-modal.component';
import { StateDeleteModalComponent } from '../../features/states/state-delete-modal.component';
import { ConfirmDeleteModalComponent } from './confirm-delete-modal.component';
import { HoldButtonComponent } from './hold-button.component';

function stubRafWithClock() {
  let now = 1000;
  let nextId = 1;
  const callbacks = new Map<number, FrameRequestCallback>();

  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
    const id = nextId++;
    callbacks.set(id, cb);
    return id;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    callbacks.delete(id);
  });

  const advance = (ms: number): void => {
    now += ms;
    const pending = [...callbacks.values()];
    callbacks.clear();
    for (const cb of pending) {
      cb(now);
    }
  };

  return { advance };
}

describe('ConfirmDeleteModalComponent & delete modal wrappers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('requires holding the button to emit confirmDelete', async () => {
    const raf = stubRafWithClock();

    await TestBed.configureTestingModule({
      imports: [ConfirmDeleteModalComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(ConfirmDeleteModalComponent);
    fixture.componentRef.setInput('title', 'Delete item?');
    fixture.componentRef.setInput('entityName', 'Demo item');
    fixture.componentRef.setInput('cancelLabel', 'Cancel');
    fixture.componentRef.setInput('deleteLabel', 'Delete forever');
    fixture.componentRef.setInput('holdDurationMs', 500);

    const confirmSpy = vi.fn();
    fixture.componentInstance.confirmDelete.subscribe(confirmSpy);
    fixture.detectChanges();

    const holdDebug = fixture.debugElement.query(By.directive(HoldButtonComponent));
    expect(holdDebug).not.toBeNull();
    const holdBtnEl = fixture.nativeElement.querySelector(
      '[data-testid="confirm-delete-hold-btn"]',
    ) as HTMLButtonElement;
    expect(holdBtnEl).not.toBeNull();

    // Quick click / short hold must NOT confirm deletion
    holdBtnEl.click();
    expect(confirmSpy).not.toHaveBeenCalled();

    holdBtnEl.dispatchEvent(new Event('pointerdown'));
    raf.advance(200);
    holdBtnEl.dispatchEvent(new Event('pointerup'));
    expect(confirmSpy).not.toHaveBeenCalled();

    // Full hold MUST confirm deletion
    holdBtnEl.dispatchEvent(new Event('pointerdown'));
    raf.advance(550);
    expect(confirmSpy).toHaveBeenCalledTimes(1);
  });

  it('emits deleteForever from habit, state, and goal delete modals when hold completes', async () => {
    const raf = stubRafWithClock();
    const nowIso = '2026-12-27T10:00:00.000Z';

    const habit: HabitDefinition = {
      id: '00000000-0000-4000-8000-000000000001',
      name: 'Leer',
      modality: 'BOOLEAN',
      recurrence: 'DAILY',
      targetThreshold: 1,
      heatmapRange: 'WEEK',
      archived: false,
      createdAt: nowIso,
    };
    const state: StateDefinition = {
      id: '00000000-0000-4000-8000-000000000002',
      name: 'Energía',
      minScale: 0,
      maxScale: 10,
      decimalPlaces: 0,
      chartRange: 'MONTH',
      archived: false,
      createdAt: nowIso,
    };
    const goal: GoalDefinition = {
      id: '00000000-0000-4000-8000-000000000003',
      title: 'Beta',
      status: 'ACTIVE',
      recurrence: 'NONE',
      computationType: 'MILESTONES',
      startDate: '2026-12-01',
      deadline: '2026-12-31',
      milestones: [],
      milestonePeriodCompletions: {},
      targetDirection: 'AT_LEAST',
      createdAt: nowIso,
    };

    await TestBed.configureTestingModule({
      imports: [HabitDeleteModalComponent, StateDeleteModalComponent, GoalDeleteModalComponent],
    }).compileComponents();

    const habitFixture = TestBed.createComponent(HabitDeleteModalComponent);
    habitFixture.componentRef.setInput('habit', habit);
    const habitSpy = vi.fn();
    habitFixture.componentInstance.deleteForever.subscribe(habitSpy);
    habitFixture.detectChanges();
    (
      habitFixture.nativeElement.querySelector(
        '[data-testid="confirm-delete-hold-btn"]',
      ) as HTMLButtonElement
    ).dispatchEvent(new Event('pointerdown'));
    raf.advance(1200);
    expect(habitSpy).toHaveBeenCalledTimes(1);

    const stateFixture = TestBed.createComponent(StateDeleteModalComponent);
    stateFixture.componentRef.setInput('state', state);
    const stateSpy = vi.fn();
    stateFixture.componentInstance.deleteForever.subscribe(stateSpy);
    stateFixture.detectChanges();
    (
      stateFixture.nativeElement.querySelector(
        '[data-testid="confirm-delete-hold-btn"]',
      ) as HTMLButtonElement
    ).dispatchEvent(new Event('pointerdown'));
    raf.advance(1200);
    expect(stateSpy).toHaveBeenCalledTimes(1);

    const goalFixture = TestBed.createComponent(GoalDeleteModalComponent);
    goalFixture.componentRef.setInput('goal', goal);
    const goalSpy = vi.fn();
    goalFixture.componentInstance.deleteForever.subscribe(goalSpy);
    goalFixture.detectChanges();
    (
      goalFixture.nativeElement.querySelector(
        '[data-testid="confirm-delete-hold-btn"]',
      ) as HTMLButtonElement
    ).dispatchEvent(new Event('pointerdown'));
    raf.advance(1200);
    expect(goalSpy).toHaveBeenCalledTimes(1);
  });
});
