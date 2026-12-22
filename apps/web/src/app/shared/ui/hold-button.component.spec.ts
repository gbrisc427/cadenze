import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { HoldButtonComponent } from './hold-button.component';

describe('HoldButtonComponent', () => {
  it('cancels on short press without emitting confirmed', async () => {
    await TestBed.configureTestingModule({
      imports: [HoldButtonComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(HoldButtonComponent);
    fixture.componentRef.setInput('label', 'Delete');
    fixture.componentRef.setInput('durationMs', 500);
    const confirmedSpy = vi.fn();
    fixture.componentInstance.confirmed.subscribe(confirmedSpy);
    fixture.detectChanges();

    fixture.componentInstance.startHold();
    expect(fixture.componentInstance.isHolding()).toBe(true);
    fixture.componentInstance.cancelHold();
    expect(fixture.componentInstance.isHolding()).toBe(false);
    expect(confirmedSpy).not.toHaveBeenCalled();
  });
});
