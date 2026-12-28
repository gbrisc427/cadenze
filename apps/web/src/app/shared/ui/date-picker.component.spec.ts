import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DatePickerComponent } from './date-picker.component';

describe('DatePickerComponent', () => {
  it('opens popover, emits selected date, and closes on selection or Escape', async () => {
    await TestBed.configureTestingModule({ imports: [DatePickerComponent] }).compileComponents();
    const fixture = TestBed.createComponent(DatePickerComponent);
    fixture.componentRef.setInput('value', '2026-12-23');
    fixture.componentRef.setInput('max', '2026-12-23');
    fixture.detectChanges();

    const emitted: string[] = [];
    fixture.componentInstance.valueChange.subscribe((d: string) => emitted.push(d));

    const trigger = fixture.nativeElement.querySelector('[data-testid="date-picker"]') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="date-picker-popover"]')).not.toBeNull();

    const validDay = fixture.nativeElement.querySelector('[data-date="2026-12-20"]') as HTMLButtonElement;
    validDay.click();
    fixture.detectChanges();

    expect(emitted).toEqual(['2026-12-20']);
    expect(fixture.nativeElement.querySelector('[data-testid="date-picker-popover"]')).toBeNull();

    trigger.click();
    fixture.detectChanges();
    fixture.componentInstance.onEscape();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="date-picker-popover"]')).toBeNull();
  });

  it('disables dates outside [min, max] and blocks steppers past max', async () => {
    await TestBed.configureTestingModule({ imports: [DatePickerComponent] }).compileComponents();
    const fixture = TestBed.createComponent(DatePickerComponent);
    fixture.componentRef.setInput('value', '2026-12-23');
    fixture.componentRef.setInput('min', '2026-12-10');
    fixture.componentRef.setInput('max', '2026-12-23');
    fixture.componentRef.setInput('showSteppers', true);
    fixture.detectChanges();

    const nextBtn = fixture.nativeElement.querySelector('[data-testid="date-picker-next"]') as HTMLButtonElement;
    expect(nextBtn.disabled).toBe(true);

    const trigger = fixture.nativeElement.querySelector('[data-testid="date-picker"]') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const futureCell = fixture.nativeElement.querySelector('[data-date="2026-12-24"]') as HTMLButtonElement;
    const beforeMinCell = fixture.nativeElement.querySelector('[data-date="2026-12-09"]') as HTMLButtonElement;
    expect(futureCell.disabled).toBe(true);
    expect(beforeMinCell.disabled).toBe(true);
  });

  it('switches to month picker mode and returns to days mode on month select', async () => {
    await TestBed.configureTestingModule({ imports: [DatePickerComponent] }).compileComponents();
    const fixture = TestBed.createComponent(DatePickerComponent);
    fixture.componentRef.setInput('value', '2026-12-23');
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('[data-testid="date-picker"]') as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();

    const toggle = fixture.nativeElement.querySelector('[data-testid="date-picker-month-toggle"]') as HTMLButtonElement;
    toggle.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.mode()).toBe('months');
    const janBtn = fixture.nativeElement.querySelector('[data-month="0"]') as HTMLButtonElement;
    janBtn.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.mode()).toBe('days');
    expect(fixture.componentInstance.viewMonth()).toBe(0);
  });
});
