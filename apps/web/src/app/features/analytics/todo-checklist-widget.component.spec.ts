import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { TodoChecklistItem } from '@cadenze/shared';
import { TodoChecklistWidgetComponent } from './todo-checklist-widget.component';

describe('TodoChecklistWidgetComponent', () => {
  beforeEach(async () => {
    vi.useFakeTimers();
    await TestBed.configureTestingModule({
      imports: [TodoChecklistWidgetComponent],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('adds a new task when submitting text', () => {
    const fixture = TestBed.createComponent(TodoChecklistWidgetComponent);
    const emitted: TodoChecklistItem[][] = [];
    fixture.componentInstance.itemsChange.subscribe((items) => emitted.push(items));
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('[data-testid="todo-widget-input"]') as HTMLInputElement;
    input.value = 'Revisar widgets';
    input.dispatchEvent(new Event('input'));
    fixture.componentInstance.addItem();

    expect(emitted.length).toBe(1);
    expect(emitted[0].length).toBe(1);
    expect(emitted[0][0].text).toBe('Revisar widgets');
  });

  it('waits 2 seconds before removing a checked item', () => {
    const initial: TodoChecklistItem[] = [
      { id: 't-1', text: 'Tarea 1', createdAt: '2026-12-25T10:00:00.000Z' },
      { id: 't-2', text: 'Tarea 2', createdAt: '2026-12-25T10:05:00.000Z' },
    ];
    const fixture = TestBed.createComponent(TodoChecklistWidgetComponent);
    fixture.componentRef.setInput('items', initial);
    const emitted: TodoChecklistItem[][] = [];
    fixture.componentInstance.itemsChange.subscribe((items) => emitted.push(items));
    fixture.detectChanges();

    fixture.componentInstance.toggleItem('t-1');
    fixture.detectChanges();
    expect(fixture.componentInstance.pendingRemovalIds().has('t-1')).toBe(true);
    expect(emitted.length).toBe(0);

    vi.advanceTimersByTime(1999);
    expect(emitted.length).toBe(0);

    vi.advanceTimersByTime(1);
    expect(emitted.length).toBe(1);
    expect(emitted[0].map((i) => i.id)).toEqual(['t-2']);
  });

  it('cancels removal when unchecked before 2 seconds pass', () => {
    const initial: TodoChecklistItem[] = [
      { id: 't-1', text: 'Tarea 1', createdAt: '2026-12-25T10:00:00.000Z' },
    ];
    const fixture = TestBed.createComponent(TodoChecklistWidgetComponent);
    fixture.componentRef.setInput('items', initial);
    const emitted: TodoChecklistItem[][] = [];
    fixture.componentInstance.itemsChange.subscribe((items) => emitted.push(items));
    fixture.detectChanges();

    fixture.componentInstance.toggleItem('t-1');
    vi.advanceTimersByTime(1000);
    // Desmarcar antes de 2s cancela el borrado
    fixture.componentInstance.toggleItem('t-1');
    vi.advanceTimersByTime(3000);

    expect(fixture.componentInstance.pendingRemovalIds().has('t-1')).toBe(false);
    expect(emitted.length).toBe(0);
  });
});
