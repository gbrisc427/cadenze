import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedTabsComponent } from './segmented-tabs.component';

describe('SegmentedTabsComponent', () => {
  it('computes active sliding index and emits selected tab id', async () => {
    await TestBed.configureTestingModule({
      imports: [SegmentedTabsComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(SegmentedTabsComponent);
    const component = fixture.componentInstance;
    const emitSpy = vi.fn();
    component.selectTab.subscribe(emitSpy);

    fixture.componentRef.setInput('tabs', [
      { id: 'habits', label: 'Hábitos', count: 3 },
      { id: 'states', label: 'Estados', count: 2 },
      { id: 'goals', label: 'Metas' },
    ]);
    fixture.componentRef.setInput('activeId', 'states');
    fixture.detectChanges();

    expect(component.activeIndex()).toBe(1);
    const buttons = fixture.nativeElement.querySelectorAll('button[role="tab"]');
    expect(buttons.length).toBe(3);

    (buttons[2] as HTMLButtonElement).click();
    expect(emitSpy).toHaveBeenCalledWith('goals');
  });
});
