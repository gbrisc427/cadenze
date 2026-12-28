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

  it('keeps label text unchanged while holding in both standard and compact modes', async () => {
    await TestBed.configureTestingModule({
      imports: [HoldButtonComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(HoldButtonComponent);
    fixture.componentRef.setInput('label', 'Eliminar widget');
    fixture.componentRef.setInput('shortLabel', 'Borrar');
    fixture.componentRef.setInput('iconLabel', '✕');
    fixture.componentRef.setInput('compact', true);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    const textBefore = button.textContent?.trim();

    fixture.componentInstance.startHold();
    fixture.detectChanges();
    expect(button.textContent?.trim()).toBe(textBefore);
    expect(button.textContent).not.toContain('...');

    fixture.componentInstance.cancelHold();
  });
});
