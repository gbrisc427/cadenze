import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { RollingCounterComponent } from './rolling-counter.component';

describe('RollingCounterComponent', () => {
  it('emits incremented/decremented values and detects threshold completion', async () => {
    await TestBed.configureTestingModule({
      imports: [RollingCounterComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(RollingCounterComponent);
    const changeSpy = vi.fn();
    fixture.componentInstance.valueChange.subscribe(changeSpy);
    fixture.componentRef.setInput('value', 4);
    fixture.componentRef.setInput('threshold', 5);
    fixture.detectChanges();

    expect(fixture.componentInstance.reachedThreshold()).toBe(false);
    fixture.componentInstance.stepOnce(1);
    expect(changeSpy).toHaveBeenCalledWith(5);

    fixture.componentRef.setInput('value', 5);
    fixture.detectChanges();
    expect(fixture.componentInstance.reachedThreshold()).toBe(true);
  });

  it('allows typing a numeric value directly and emits it on Enter', async () => {
    await TestBed.configureTestingModule({
      imports: [RollingCounterComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(RollingCounterComponent);
    const changeSpy = vi.fn();
    fixture.componentInstance.valueChange.subscribe(changeSpy);
    fixture.componentRef.setInput('value', 2);
    fixture.componentRef.setInput('threshold', 10);
    fixture.detectChanges();

    fixture.componentInstance.startEditing();
    fixture.detectChanges();

    const inputEl = fixture.nativeElement.querySelector(
      '[data-testid="rolling-counter-input"]',
    ) as HTMLInputElement | null;
    expect(inputEl).not.toBeNull();

    inputEl!.value = '12';
    inputEl!.dispatchEvent(new Event('input'));
    fixture.componentInstance.commitEditing();
    fixture.detectChanges();

    expect(changeSpy).toHaveBeenCalledWith(12);
    expect(fixture.componentInstance.editing()).toBe(false);
  });
});
