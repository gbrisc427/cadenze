import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import type { AnalyticsOverviewResult, RelationshipGraphResult } from '@cadenze/shared';
import { ANALYTICS_GATEWAY, type AnalyticsGateway } from '../../core/gateways/analytics.gateway';
import { USER_CONFIG_GATEWAY, type UserConfigGateway } from '../../core/gateways/user-config.gateway';
import { VAULT_GATEWAY, type VaultGateway } from '../../core/gateways/vault.gateway';
import { AnalyticsComponent } from './analytics.component';

const MOCK_OVERVIEW: AnalyticsOverviewResult = {
  year: 2026,
  month: '12',
  habits: [],
  states: [],
  goalsSummary: {
    total: 2,
    draft: 0,
    active: 1,
    completed: 1,
    abandoned: 0,
    averageActiveProgress: 50,
  },
};

const MOCK_GRAPH: RelationshipGraphResult = {
  nodes: [],
  edges: [],
};

describe('AnalyticsComponent', () => {
  let fixture: ComponentFixture<AnalyticsComponent>;
  let analyticsGateway: AnalyticsGateway;

  beforeEach(async () => {
    analyticsGateway = {
      getOverview: vi.fn().mockResolvedValue(MOCK_OVERVIEW),
      getGraph: vi.fn().mockResolvedValue(MOCK_GRAPH),
    };

    const userConfigGateway: UserConfigGateway = {
      get: vi.fn().mockResolvedValue({
        username: 'Gabriel',
        language: 'es',
        theme: 'dark',
        accentColor: '#78A6C2',
        sectionSeparator: '---',
        onboardingCompleted: true,
        updatedAt: new Date().toISOString(),
      }),
      update: vi.fn().mockResolvedValue({
        username: 'Gabriel',
        language: 'es',
        theme: 'dark',
        accentColor: '#78A6C2',
        sectionSeparator: '---',
        onboardingCompleted: true,
        updatedAt: new Date().toISOString(),
      }),
    };

    const vaultGateway: VaultGateway = {
      getStatus: vi.fn().mockResolvedValue({ hasVault: false, vaultPath: null, exists: false }),
      selectFolder: vi.fn().mockResolvedValue(null),
      create: vi.fn(),
      open: vi.fn(),
      relocate: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [AnalyticsComponent],
      providers: [
        { provide: ANALYTICS_GATEWAY, useValue: analyticsGateway },
        { provide: USER_CONFIG_GATEWAY, useValue: userConfigGateway },
        { provide: VAULT_GATEWAY, useValue: vaultGateway },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AnalyticsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders tabs, global range select options, and the 5 default bento widgets even without persisted analyticsDashboard', () => {
    const el: HTMLElement = fixture.nativeElement;

    const text = el.textContent ?? '';
    expect(text.toUpperCase()).toContain('RESUMEN');
    expect(text.toUpperCase()).toContain('GRAFO');

    const select = el.querySelector('[data-testid="analytics-global-filter"]') as HTMLSelectElement | null;
    expect(select).not.toBeNull();
    expect(select!.querySelectorAll('option').length).toBe(8);

    const widgets = el.querySelectorAll('app-analytics-widget-card');
    expect(widgets.length).toBe(5);
  });

  it('renders drag-to-resize handles instead of a size-cycle button and updates widget dimensions via onResizeWidget', async () => {
    const el: HTMLElement = fixture.nativeElement;
    const resizeHandles = el.querySelectorAll('[data-testid="widget-resize-handle"]');
    expect(resizeHandles.length).toBe(5);

    const resizeEHandles = el.querySelectorAll('[data-testid="widget-resize-e"]');
    expect(resizeEHandles.length).toBe(5);

    const resizeSHandles = el.querySelectorAll('[data-testid="widget-resize-s"]');
    expect(resizeSHandles.length).toBe(5);

    const component = fixture.componentInstance;
    await component.onResizeWidget({ id: 'default-rings', colSpan: 2, rowSpan: 1, axis: 'e' });
    fixture.detectChanges();

    // Expand default-rings vertically to 2x2 (allowed by rings spec), then drag E axis to 4 keeping rowSpan locked at 2
    await component.onResizeWidget({ id: 'default-rings', colSpan: 2, rowSpan: 2, axis: 's' });
    await component.onResizeWidget({ id: 'default-rings', colSpan: 4, rowSpan: 3, axis: 'e' });
    const updated = component.placedWidgets().find((w) => w.id === 'default-rings');
    expect(updated?.colSpan).toBe(4);
    expect(updated?.rowSpan).toBe(2);

    // Top-right size badges exist for every widget
    const badges = el.querySelectorAll('[data-testid="widget-size-badge"]');
    expect(badges.length).toBe(5);

    // Move widget leaving empty columns to the left
    await component.onMoveWidget({ id: 'default-bars', colStart: 5, rowStart: 4 });
    const moved = component.placedWidgets().find((w) => w.id === 'default-bars');
    expect(moved?.colStart).toBe(5);
    expect(moved?.rowStart).toBe(4);
  });
});
