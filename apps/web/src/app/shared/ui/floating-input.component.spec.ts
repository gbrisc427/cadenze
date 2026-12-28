import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { FloatingInputComponent } from './floating-input.component';

describe('FloatingInputComponent', () => {
  it('floats the label on focus and when value is non-empty', () => {
    const fixture = TestBed.createComponent(FloatingInputComponent);
    fixture.componentRef.setInput('label', 'Titulo');
    fixture.componentRef.setInput('value', '');
    fixture.detectChanges();

    const label: HTMLElement = fixture.nativeElement.querySelector('label');
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');

    expect(label.classList.contains('top-2.5')).toBe(true);
    expect(label.classList.contains('font-mono')).toBe(true);

    input.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(label.classList.contains('-top-2')).toBe(true);

    input.dispatchEvent(new FocusEvent('blur'));
    fixture.detectChanges();
    expect(label.classList.contains('top-2.5')).toBe(true);

    fixture.componentRef.setInput('value', 'Leer');
    fixture.detectChanges();
    expect(label.classList.contains('-top-2')).toBe(true);
  });

  it('emits sliced valueChange and shows counter when maxLength is set', () => {
    const fixture = TestBed.createComponent(FloatingInputComponent);
    const spy = vi.fn();
    fixture.componentInstance.valueChange.subscribe(spy);
    fixture.componentRef.setInput('label', 'Descripcion');
    fixture.componentRef.setInput('multiline', true);
    fixture.componentRef.setInput('maxLength', 5);
    fixture.componentRef.setInput('showCounter', true);
    fixture.componentRef.setInput('value', 'abc');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('3 / 5');

    const textarea: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    textarea.value = 'abcdefgh';
    textarea.dispatchEvent(new Event('input'));
    expect(spy).toHaveBeenCalledWith('abcde');
  });
});
