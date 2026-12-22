import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StateDefinition } from '@cadenze/shared';
import { STATE_GATEWAY, type StateGateway } from '../../core/gateways/state.gateway';
import { StatePanelComponent } from './state-panel.component';

describe('StatePanelComponent (Nivel 3 — null vs 0)', () => {
  let states: StateDefinition[];
  let logDaySpy: ReturnType<typeof vi.fn>;
  let archiveSpy: ReturnType<typeof vi.fn>;
  let deleteSpy: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    states = [
      {
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Estrés',
        minScale: 0,
        maxScale: 10,
        decimalPlaces: 0,
        unit: '/10',
        chartRange: 'WEEK',
        archived: false,
        createdAt: '2026-12-01T08:00:00.000Z',
      },
    ];

    logDaySpy = vi.fn(async (payload: { stateId: string; date: string; value: number | null }) => ({
      date: payload.date,
      month: payload.date.slice(0, 7),
      items: states
        .filter((s) => !s.archived)
        .map((state) => ({
          state,
          entry:
            state.id === payload.stateId
              ? { day: Number(payload.date.slice(8, 10)), value: payload.value }
              : null,
          monthlyStats: {
            recordedDays: payload.value !== null ? 1 : 0,
            average: payload.value,
            min: payload.value,
            max: payload.value,
          },
        })),
    }));

    archiveSpy = vi.fn(async ({ id }: { id: string }) => {
      states = states.map((s) => (s.id === id ? { ...s, archived: true } : s));
      return states.find((s) => s.id === id)!;
    });

    deleteSpy = vi.fn(async ({ id }: { id: string }) => {
      states = states.filter((s) => s.id !== id);
    });

    const gatewayStub: StateGateway = {
      list: async (req) =>
        req?.includeArchived ? [...states] : states.filter((s) => !s.archived),
      create: async (req) => {
        const created: StateDefinition = {
          id: '22222222-2222-4222-8222-222222222222',
          ...req,
          decimalPlaces: req.decimalPlaces ?? 0,
          chartRange: 'WEEK',
          archived: false,
          createdAt: '2026-12-21T10:00:00.000Z',
        };
        states = [...states, created];
        return created;
      },
      update: async (req) => states.find((s) => s.id === req.id)!,
      archive: archiveSpy as StateGateway['archive'],
      delete: deleteSpy as StateGateway['delete'],
      logDay: logDaySpy as StateGateway['logDay'],
      getDayLogs: async ({ date }) => ({
        date,
        month: date.slice(0, 7),
        items: states
          .filter((s) => !s.archived)
          .map((state) => ({
            state,
            entry: null,
            monthlyStats: { recordedDays: 0, average: null, min: null, max: null },
          })),
      }),
      getHistory: async () => ({
        state: states[0]!,
        points: [],
        summary: { recordedDays: 0, average: null, min: null, max: null },
      }),
    };

    await TestBed.configureTestingModule({
      imports: [StatePanelComponent],
      providers: [{ provide: STATE_GATEWAY, useValue: gatewayStub }],
    }).compileComponents();
  });

  it('records 0 explicitly and null when omitted, and blocks future dates', async () => {
    const fixture = TestBed.createComponent(StatePanelComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('date', '2026-12-21');
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    await component.ngOnInit();

    await component.onLogValue(states[0]!.id, 0);
    expect(logDaySpy).toHaveBeenCalledWith({
      stateId: states[0]!.id,
      date: '2026-12-21',
      value: 0,
    });
    expect(component.items()[0]?.monthlyStats.recordedDays).toBe(1);
    expect(component.items()[0]?.monthlyStats.average).toBe(0);

    await component.onLogValue(states[0]!.id, null);
    expect(logDaySpy).toHaveBeenCalledWith({
      stateId: states[0]!.id,
      date: '2026-12-21',
      value: null,
    });
    expect(component.items()[0]?.monthlyStats.recordedDays).toBe(0);
    expect(component.items()[0]?.monthlyStats.average).toBeNull();

    await component.onDateChange('2026-12-25');
    expect(component.selectedDate()).toBe('2026-12-21');
    expect(component.errorMessage()).not.toBeNull();
  });

  it('supports both archive and permanent deletion', async () => {
    const fixture = TestBed.createComponent(StatePanelComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('date', '2026-12-21');
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    await component.ngOnInit();

    await component.onArchiveState(states[0]!.id);
    expect(archiveSpy).toHaveBeenCalledTimes(1);

    await component.onDeleteStateForever(states[0]!.id);
    expect(deleteSpy).toHaveBeenCalledTimes(1);
  });

  it('opens create modal, submits new state via DOM and surfaces gateway errors visibly', async () => {
    const fixture = TestBed.createComponent(StatePanelComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('date', '2026-12-21');
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    await component.ngOnInit();
    fixture.detectChanges();

    const addBtn = fixture.nativeElement.querySelector('[data-testid="state-add-btn"]') as HTMLButtonElement;
    addBtn.click();
    fixture.detectChanges();

    const nameInput = fixture.nativeElement.querySelector('[data-testid="state-form-name"]') as HTMLInputElement;
    const minInput = fixture.nativeElement.querySelector('[data-testid="state-form-min"]') as HTMLInputElement;
    const maxInput = fixture.nativeElement.querySelector('[data-testid="state-form-max"]') as HTMLInputElement;
    const allowDecimalsCheckbox = fixture.nativeElement.querySelector('[data-testid="state-form-allow-decimals"]') as HTMLInputElement;
    const submitBtn = fixture.nativeElement.querySelector('[data-testid="state-form-submit"]') as HTMLButtonElement;

    nameInput.value = 'Peso';
    nameInput.dispatchEvent(new Event('input'));
    minInput.value = '50';
    minInput.dispatchEvent(new Event('input'));
    maxInput.value = '90,5';
    maxInput.dispatchEvent(new Event('input'));
    allowDecimalsCheckbox.checked = true;
    allowDecimalsCheckbox.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const decimalsInput = fixture.nativeElement.querySelector('[data-testid="state-form-decimals"]') as HTMLInputElement;
    decimalsInput.value = '2';
    decimalsInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    submitBtn.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(component.formError()).toBeNull();
    expect(component.formModalOpen()).toBe(false);
    expect(states.some((s) => s.name === 'Peso' && s.maxScale === 90.5 && s.decimalPlaces === 2)).toBe(true);

    // Verificar step="1" para estado entero y step="0.01" para 2 decimales
    const sliders = fixture.nativeElement.querySelectorAll('[data-testid="state-range-input"]');
    expect((sliders[0] as HTMLInputElement).getAttribute('step')).toBe('1');
    expect((sliders[1] as HTMLInputElement).getAttribute('step')).toBe('0.01');

    // Simular error IPC: el modal debe permanecer abierto mostrando el error
    const gateway = TestBed.inject(STATE_GATEWAY);
    vi.spyOn(gateway, 'create').mockRejectedValueOnce(new Error('ELECTRON_RESTART_REQUIRED'));
    component.openCreateModal();
    await component.onSaveState({ name: 'Fallo', minScale: 0, maxScale: 10, decimalPlaces: 0 });
    fixture.detectChanges();

    expect(component.createOpen()).toBe(true);
    expect(component.formError()).toContain('ELECTRON_RESTART_REQUIRED');
  });
});
