import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ActivityRingsComponent } from './activity-rings.component';

describe('ActivityRingsComponent', () => {
  it('renders concentric SVG rings and clamps out-of-range percentages', async () => {
    await TestBed.configureTestingModule({
      imports: [ActivityRingsComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(ActivityRingsComponent);
    fixture.componentRef.setInput('rings', [
      { label: 'Hábitos', valueText: '2/3', percent: 67, color: 'var(--ring-habit)' },
      { label: 'Estados', valueText: '100%', percent: 140, color: 'var(--ring-state)' },
      { label: 'Metas', valueText: '0%', percent: -10, color: 'var(--ring-goal)' },
    ]);
    fixture.detectChanges();

    const rings = fixture.componentInstance.computedRings();
    expect(rings).toHaveLength(3);
    expect(rings[1]?.percent).toBe(100);
    expect(rings[2]?.percent).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('2/3');
    expect(fixture.nativeElement.querySelectorAll('circle').length).toBe(6);
  });
});
