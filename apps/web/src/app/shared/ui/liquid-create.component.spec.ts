import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LiquidCreateComponent } from './liquid-create.component';

@Component({
  standalone: true,
  imports: [LiquidCreateComponent],
  template: `
    <app-liquid-create
      [open]="open()"
      title="Nuevo"
      triggerTestId="test-liq-trigger"
      (openChange)="open.set($event)"
    >
      <p data-testid="test-liq-body">Form</p>
    </app-liquid-create>
  `,
})
class TestHostComponent {
  readonly open = signal(false);
}

describe('LiquidCreateComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('does not block pointer events on host and opens inline panel when clicking the + trigger', () => {
    const el: HTMLElement = fixture.nativeElement;
    const compHost = el.querySelector('app-liquid-create') as HTMLElement;
    expect(compHost.classList.contains('pointer-events-none')).toBe(false);

    const btn = el.querySelector('[data-testid="test-liq-trigger"]') as HTMLButtonElement | null;
    expect(btn).not.toBeNull();
    btn!.click();
    fixture.detectChanges();

    expect(host.open()).toBe(true);
    expect(el.querySelector('[data-testid="test-liq-body"]')).not.toBeNull();
  });
});
