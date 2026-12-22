import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { StateEvolutionChartComponent } from './state-evolution-chart.component';

describe('StateEvolutionChartComponent spotlight indicator', () => {
  it('generates unique beam gradient IDs across multiple chart instances', async () => {
    await TestBed.configureTestingModule({
      imports: [StateEvolutionChartComponent],
    }).compileComponents();

    const f1 = TestBed.createComponent(StateEvolutionChartComponent);
    const f2 = TestBed.createComponent(StateEvolutionChartComponent);
    expect(f1.componentInstance.beamGradientId).not.toBe(f2.componentInstance.beamGradientId);
  });

  it('renders spotlight beam behind series paths without a vertical crosshair line', async () => {
    await TestBed.configureTestingModule({
      imports: [StateEvolutionChartComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(StateEvolutionChartComponent);
    fixture.componentRef.setInput('points', [
      { date: '2026-12-20', value: 4 },
      { date: '2026-12-21', value: 8 },
    ]);
    fixture.detectChanges();

    const svg: SVGSVGElement = fixture.nativeElement.querySelector('svg');
    const beam = svg.querySelector('[data-testid="chart-spotlight-beam"]') as SVGRectElement;
    const firstPath = svg.querySelector('path') as SVGPathElement;

    expect(beam).not.toBeNull();
    expect(firstPath).not.toBeNull();
    // Beam must appear before series paths in DOM order so it paints behind them.
    expect(beam.compareDocumentPosition(firstPath) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Ensure no vertical crosshair line (x1 === x2) exists.
    const lines = Array.from(svg.querySelectorAll('line'));
    const verticalCrosshair = lines.find(
      (line) => line.getAttribute('x1') === line.getAttribute('x2'),
    );
    expect(verticalCrosshair).toBeUndefined();
  });

  it('shows beam on non-null hover, hides on null hover and on pointer leave', async () => {
    await TestBed.configureTestingModule({
      imports: [StateEvolutionChartComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(StateEvolutionChartComponent);
    fixture.componentRef.setInput('points', [
      { date: '2026-12-20', value: 8 },
      { date: '2026-12-21', value: null },
    ]);
    fixture.componentRef.setInput('minScale', 0);
    fixture.componentRef.setInput('maxScale', 10);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    const svg = fixture.nativeElement.querySelector('svg') as SVGSVGElement;
    svg.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 720, height: 250, right: 720, bottom: 250, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;

    // Move near first point (non-null value 8)
    component.onSvgPointerMove({ currentTarget: svg, clientX: 60 } as unknown as PointerEvent);
    expect(component.hovered()?.date).toBe('2026-12-20');
    expect(component.beamOpacity()).toBe(1);
    expect(component.beamHeight()).toBeGreaterThan(0);

    // Move near second point (null omission) -> tooltip stays active, beam hides
    component.onSvgPointerMove({ currentTarget: svg, clientX: 690 } as unknown as PointerEvent);
    expect(component.hovered()?.date).toBe('2026-12-21');
    expect(component.beamOpacity()).toBe(0);

    // Pointer leave clears both
    component.onSvgPointerLeave();
    expect(component.hovered()).toBeNull();
    expect(component.beamOpacity()).toBe(0);
  });

  it('emits selectDate when clicking a hovered point on the line chart', async () => {
    await TestBed.configureTestingModule({
      imports: [StateEvolutionChartComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(StateEvolutionChartComponent);
    fixture.componentRef.setInput('points', [
      { date: '2026-12-20', value: 4 },
      { date: '2026-12-21', value: 8 },
    ]);
    fixture.detectChanges();

    const emitted: string[] = [];
    const component = fixture.componentInstance;
    component.selectDate.subscribe((date: string) => emitted.push(date));

    const svg = fixture.nativeElement.querySelector('svg') as SVGSVGElement;
    svg.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 720, height: 250, right: 720, bottom: 250, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;

    component.onSvgPointerMove({ currentTarget: svg, clientX: 60 } as unknown as PointerEvent);
    component.onSvgClick();
    expect(emitted).toEqual(['2026-12-20']);
  });
});
