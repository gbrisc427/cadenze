import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { RollingNumberComponent } from './rolling-number.component';

describe('RollingNumberComponent', () => {
  it('renders rolling digit columns for integers and decimals', async () => {
    await TestBed.configureTestingModule({ imports: [RollingNumberComponent] }).compileComponents();
    const fixture = TestBed.createComponent(RollingNumberComponent);

    fixture.componentRef.setInput('value', 75);
    fixture.detectChanges();
    expect(fixture.componentInstance.tokens()).toEqual([
      { kind: 'digit', digit: 7 },
      { kind: 'digit', digit: 5 },
    ]);

    fixture.componentRef.setInput('value', 18.5);
    fixture.componentRef.setInput('decimals', 1);
    fixture.detectChanges();
    expect(fixture.componentInstance.tokens()).toEqual([
      { kind: 'digit', digit: 1 },
      { kind: 'digit', digit: 8 },
      { kind: 'char', char: '.' },
      { kind: 'digit', digit: 5 },
    ]);
  });

  it('renders em-dash when value is null', async () => {
    await TestBed.configureTestingModule({ imports: [RollingNumberComponent] }).compileComponents();
    const fixture = TestBed.createComponent(RollingNumberComponent);
    fixture.componentRef.setInput('value', null);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="rolling-number-empty"]')?.textContent?.trim()).toBe('—');
  });

  it('applies suffix and suffixScale (7/10 = 0.7em)', async () => {
    await TestBed.configureTestingModule({ imports: [RollingNumberComponent] }).compileComponents();
    const fixture = TestBed.createComponent(RollingNumberComponent);
    fixture.componentRef.setInput('value', 80);
    fixture.componentRef.setInput('suffix', '%');
    fixture.componentRef.setInput('suffixScale', 0.7);
    fixture.detectChanges();

    const suffixEl = fixture.nativeElement.querySelector('[data-testid="rolling-number-suffix"]') as HTMLElement;
    expect(suffixEl).not.toBeNull();
    expect(suffixEl.textContent?.trim()).toBe('%');
    expect(suffixEl.style.fontSize).toBe('0.7em');
  });
});
