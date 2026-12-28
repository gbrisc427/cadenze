import { TestBed } from '@angular/core/testing';
import { ColorPickerComponent } from './color-picker.component';
import { hexToHsv, hsvToHex, normalizeHexColor } from './color-picker.helper';

describe('color-picker.helper', () => {
  it('normalizes valid hex strings and rejects invalid ones', () => {
    expect(normalizeHexColor('#78a6c2')).toBe('#78A6C2');
    expect(normalizeHexColor('5fa8d3')).toBe('#5FA8D3');
    expect(normalizeHexColor('  #6bbf9b  ')).toBe('#6BBF9B');
    expect(normalizeHexColor('#123')).toBeNull();
    expect(normalizeHexColor('not-a-color')).toBeNull();
  });

  it('round-trips colors accurately between HEX and HSV', () => {
    for (const hex of ['#78A6C2', '#6BBF9B', '#000000', '#FFFFFF']) {
      const hsv = hexToHsv(hex);
      expect(hsvToHex(hsv.h, hsv.s, hsv.v)).toBe(hex);
    }
  });
});

describe('ColorPickerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ColorPickerComponent],
    }).compileComponents();
  });

  it('opens popover on trigger click and closes on Escape', () => {
    const fixture = TestBed.createComponent(ColorPickerComponent);
    fixture.componentRef.setInput('value', '#78A6C2');
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector(
      '[data-testid="color-picker-trigger"]',
    ) as HTMLButtonElement;
    expect(fixture.nativeElement.querySelector('[data-testid="color-picker-popover"]')).toBeNull();

    trigger.click();
    fixture.detectChanges();
    expect(
      fixture.nativeElement.querySelector('[data-testid="color-picker-popover"]'),
    ).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="color-picker-popover"]')).toBeNull();
  });

  it('commits valid HEX input and ignores invalid values', () => {
    const fixture = TestBed.createComponent(ColorPickerComponent);
    fixture.componentRef.setInput('value', '#78A6C2');
    fixture.detectChanges();

    const committed: string[] = [];
    fixture.componentInstance.colorCommit.subscribe((c) => committed.push(c));

    (
      fixture.nativeElement.querySelector(
        '[data-testid="color-picker-trigger"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector(
      '[data-testid="color-picker-hex-input"]',
    ) as HTMLInputElement;

    input.value = 'invalid';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(committed).toEqual([]);

    input.value = '#5fa8d3';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    expect(committed).toEqual(['#5FA8D3']);
  });

  it('emits default color when reset button is clicked', () => {
    const fixture = TestBed.createComponent(ColorPickerComponent);
    fixture.componentRef.setInput('value', '#E07A5F');
    fixture.componentRef.setInput('defaultColor', '#78A6C2');
    fixture.detectChanges();

    const committed: string[] = [];
    fixture.componentInstance.colorCommit.subscribe((c) => committed.push(c));

    (
      fixture.nativeElement.querySelector(
        '[data-testid="color-picker-trigger"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    const resetBtn = fixture.nativeElement.querySelector(
      '[data-testid="color-picker-reset"]',
    ) as HTMLButtonElement;
    expect(resetBtn).not.toBeNull();
    resetBtn.click();
    fixture.detectChanges();

    expect(committed).toEqual(['#78A6C2']);
  });
});
