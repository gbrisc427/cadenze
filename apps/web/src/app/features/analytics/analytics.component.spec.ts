import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  createDefaultUserConfig,
  type AnalyticsOverviewResult,
  type RelationshipGraphResult,
  type UserConfig,
  type UserConfigUpdate,
} from '@cadenze/shared';
import { ANALYTICS_GATEWAY, type AnalyticsGateway } from '../../core/gateways/analytics.gateway';
import { USER_CONFIG_GATEWAY, type UserConfigGateway } from '../../core/gateways/user-config.gateway';
import { VAULT_GATEWAY, type VaultGateway } from '../../core/gateways/vault.gateway';
import { VaultStoreService } from '../../core/services/vault-store.service';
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
    // rings (1x1,2x2), stacked-bar, area allow SE; bar and heatmap are E-only
    expect(resizeHandles.length).toBe(3);

    const resizeEHandles = el.querySelectorAll('[data-testid="widget-resize-e"]');
    expect(resizeEHandles.length).toBe(5);

    const resizeSHandles = el.querySelectorAll('[data-testid="widget-resize-s"]');
    expect(resizeSHandles.length).toBe(3);

    const component = fixture.componentInstance;
    await component.onResizeWidget({ id: 'default-rings', colSpan: 2, rowSpan: 1, axis: 'e' });
    fixture.detectChanges();

    // default-rings snaps to 1x1 (allowed: 1x1, 2x2) and expands via SE to 2x2
    expect(component.placedWidgets().find((w) => w.id === 'default-rings')?.colSpan).toBe(1);
    expect(component.placedWidgets().find((w) => w.id === 'default-rings')?.rowSpan).toBe(1);
    await component.onResizeWidget({ id: 'default-rings', colSpan: 2, rowSpan: 2, axis: 'se' });
    const updated = component.placedWidgets().find((w) => w.id === 'default-rings');
    expect(updated?.colSpan).toBe(2);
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

describe('AnalyticsComponent persistence across remount', () => {
  it('keeps an empty widget list and custom todo widgets after destroying and remounting', async () => {
    let storedConfig: UserConfig = createDefaultUserConfig({
      username: 'Gabriel',
      language: 'es',
      onboardingCompleted: true,
    });

    const userConfigGateway: UserConfigGateway = {
      get: async () => storedConfig,
      update: async (patch: UserConfigUpdate) => {
        storedConfig = {
          ...storedConfig,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        return storedConfig;
      },
    };

    const vaultGateway: VaultGateway = {
      getStatus: async () => ({
        hasVault: true,
        vaultPath: '/tmp/cadenze-vault',
        isValid: true,
      }),
      selectFolder: async () => null,
      create: async () => {
        throw new Error('unused');
      },
      open: async () => {
        throw new Error('unused');
      },
      relocate: async () => {
        throw new Error('unused');
      },
    };

    const analyticsGateway: AnalyticsGateway = {
      getOverview: vi.fn().mockResolvedValue(MOCK_OVERVIEW),
      getGraph: vi.fn().mockResolvedValue(MOCK_GRAPH),
    };

    await TestBed.configureTestingModule({
      imports: [AnalyticsComponent],
      providers: [
        { provide: ANALYTICS_GATEWAY, useValue: analyticsGateway },
        { provide: USER_CONFIG_GATEWAY, useValue: userConfigGateway },
        { provide: VAULT_GATEWAY, useValue: vaultGateway },
      ],
    }).compileComponents();

    const vaultStore = TestBed.inject(VaultStoreService);
    await vaultStore.ensureInitialized();

    // First mount: delete every preset widget
    let fixture = TestBed.createComponent(AnalyticsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    for (const w of [...fixture.componentInstance.placedWidgets()]) {
      await fixture.componentInstance.onDeleteWidget(w.id);
    }
    expect(storedConfig.analyticsDashboard.widgets).toEqual([]);
    fixture.destroy();

    // Second mount: must stay empty (no preset resurrection)
    fixture = TestBed.createComponent(AnalyticsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.componentInstance.displayedWidgets().length).toBe(0);
    expect(
      fixture.nativeElement.querySelector('[data-testid="analytics-empty-state"]'),
    ).not.toBeNull();

    // Save a custom todo widget and remount again
    await fixture.componentInstance.onSaveWidget({
      id: 'custom-todo-1',
      title: 'Mi Lista',
      chartType: 'todo',
      entityType: 'overview',
      colSpan: 2,
      rowSpan: 3,
      timeRange: '30d',
      order: 0,
      todoItems: [
        { id: 't-1', text: 'Probar persistencia', createdAt: '2026-12-26T10:00:00.000Z' },
      ],
    });
    fixture.destroy();

    fixture = TestBed.createComponent(AnalyticsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.displayedWidgets().length).toBe(1);
    expect(fixture.componentInstance.displayedWidgets()[0].id).toBe('custom-todo-1');
    expect(fixture.componentInstance.displayedWidgets()[0].todoItems?.[0]?.text).toBe(
      'Probar persistencia',
    );
  });

  it('opens the right widget gallery, quick-adds a preset widget and auto-saves on flip close', async () => {
    let storedConfig: UserConfig = createDefaultUserConfig({
      username: 'Gabriel',
      language: 'es',
      onboardingCompleted: true,
    });

    const userConfigGateway: UserConfigGateway = {
      get: async () => storedConfig,
      update: async (patch: UserConfigUpdate) => {
        storedConfig = {
          ...storedConfig,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        return storedConfig;
      },
    };

    const vaultGateway: VaultGateway = {
      getStatus: async () => ({
        hasVault: true,
        vaultPath: '/tmp/cadenze-vault',
        isValid: true,
      }),
      selectFolder: async () => null,
      create: async () => {
        throw new Error('unused');
      },
      open: async () => {
        throw new Error('unused');
      },
      relocate: async () => {
        throw new Error('unused');
      },
    };

    const analyticsGateway: AnalyticsGateway = {
      getOverview: vi.fn().mockResolvedValue(MOCK_OVERVIEW),
      getGraph: vi.fn().mockResolvedValue(MOCK_GRAPH),
    };

    await TestBed.configureTestingModule({
      imports: [AnalyticsComponent],
      providers: [
        { provide: ANALYTICS_GATEWAY, useValue: analyticsGateway },
        { provide: USER_CONFIG_GATEWAY, useValue: userConfigGateway },
        { provide: VAULT_GATEWAY, useValue: vaultGateway },
      ],
    }).compileComponents();

    const vaultStore = TestBed.inject(VaultStoreService);
    await vaultStore.ensureInitialized();

    const fixture = TestBed.createComponent(AnalyticsComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    // Gallery starts closed
    expect(component.galleryOpen()).toBe(false);
    expect(fixture.nativeElement.querySelector('[data-testid="widget-gallery-panel"]')).toBeNull();

    // Toggle gallery open and verify all 12 widgets are listed
    component.toggleGallery();
    fixture.detectChanges();
    const gallery = fixture.nativeElement.querySelector('[data-testid="widget-gallery-panel"]');
    expect(gallery).not.toBeNull();
    expect(gallery.querySelectorAll('[data-testid^="gallery-item-"]').length).toBe(12);

    // Quick-add a todo widget with default size 2x3
    await component.onQuickAddWidget('todo');
    fixture.detectChanges();
    const added = component.placedWidgets().find((w) => w.chartType === 'todo');
    expect(added).toBeDefined();
    expect(added?.colSpan).toBe(2);
    expect(added?.rowSpan).toBe(3);

    // Flip first widget, edit draft title, then flip another widget -> auto-saves first
    const firstId = added!.id;
    await component.onRequestFlipWidget(firstId);
    fixture.detectChanges();
    expect(component.flippedWidgetId()).toBe(firstId);

    const cardInstances = fixture.debugElement.children;
    expect(cardInstances.length).toBeGreaterThan(0);

    const backEl = fixture.nativeElement.querySelector(`[data-testid="widget-back-${firstId}"]`) as HTMLElement;
    const titleInput = backEl.querySelector('input') as HTMLInputElement;
    titleInput.value = 'Lista Auto Guardada';
    titleInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    // Pressing edit on a 2x2 widget flips it and auto-saves the previous one
    const otherWidget = component.placedWidgets().find((w) => w.id !== firstId && !(w.rowSpan === 1 && w.colSpan <= 2))!;
    await component.onRequestFlipWidget(otherWidget.id);
    fixture.detectChanges();
    expect(component.flippedWidgetId()).toBe(otherWidget.id);
    expect(component.modalEditWidgetId()).toBeNull();
    expect(storedConfig.analyticsDashboard.widgets.find((w) => w.id === firstId)?.title).toBe(
      'Lista Auto Guardada',
    );

    // Quick-add a KPI widget (1x1) -> opens edit modal instead of flipping
    await component.onQuickAddWidget('kpi');
    fixture.detectChanges();
    const kpiWidget = component.placedWidgets().find((w) => w.chartType === 'kpi')!;
    await component.onRequestFlipWidget(kpiWidget.id);
    fixture.detectChanges();
    expect(component.modalEditWidgetId()).toBe(kpiWidget.id);
    expect(component.flippedWidgetId()).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="widget-edit-modal"]')).not.toBeNull();

    // Closing modal auto-saves title changes
    const modal = fixture.nativeElement.querySelector('[data-testid="widget-edit-modal"]') as HTMLElement;
    const modalTitleInput = modal.querySelector('input') as HTMLInputElement;
    modalTitleInput.value = 'KPI Editado';
    modalTitleInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    (modal.querySelector('[data-testid="widget-flip-save"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(component.modalEditWidgetId()).toBeNull();
    expect(storedConfig.analyticsDashboard.widgets.find((w) => w.id === kpiWidget.id)?.title).toBe(
      'KPI Editado',
    );
  });
});
