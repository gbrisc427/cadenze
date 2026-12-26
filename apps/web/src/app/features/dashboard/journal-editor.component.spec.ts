import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultUserConfig, type JournalDayResult } from '@cadenze/shared';
import { JOURNAL_GATEWAY, type JournalGateway } from '../../core/gateways/journal.gateway';
import { USER_CONFIG_GATEWAY } from '../../core/gateways/user-config.gateway';
import { VAULT_GATEWAY } from '../../core/gateways/vault.gateway';
import { JournalEditorComponent } from './journal-editor.component';

describe('JournalEditorComponent — Live Preview & Date Policy', () => {
  let saveDaySpy: ReturnType<typeof vi.fn>;
  let addSectionSpy: ReturnType<typeof vi.fn>;
  let daysByDate: Record<string, JournalDayResult>;

  beforeEach(async () => {
    vi.useFakeTimers();

    daysByDate = {
      '2026-12-21': {
        date: '2026-12-21',
        rawMarkdown: '09:00 _____\n# Hoy\n\nParrafo inicial',
        sections: [],
        exists: true,
        wasRefactored: false,
        updatedAt: '2026-12-21T09:00:00.000Z',
      },
      '2026-12-20': {
        date: '2026-12-20',
        rawMarkdown: '10:00 _____\n# Ayer\n\nNota pasada',
        sections: [],
        exists: true,
        wasRefactored: false,
        updatedAt: '2026-12-20T10:00:00.000Z',
      },
    };

    saveDaySpy = vi.fn(async (payload: { date: string; rawMarkdown: string; allowPastEdit?: boolean }) => ({
      date: payload.date,
      rawMarkdown: payload.rawMarkdown,
      sections: [],
      exists: true,
      wasRefactored: false,
      updatedAt: new Date().toISOString(),
    }));

    addSectionSpy = vi.fn(async (payload: { date: string; rawMarkdown?: string }) => ({
      date: payload.date,
      rawMarkdown: `${payload.rawMarkdown ?? ''}\n\n12:00 _____\n`,
      sections: [],
      exists: true,
      wasRefactored: false,
      updatedAt: new Date().toISOString(),
    }));

    const gatewayStub: JournalGateway = {
      getDay: async (date: string) =>
        daysByDate[date] ?? {
          date,
          rawMarkdown: '',
          sections: [],
          exists: false,
          wasRefactored: false,
          updatedAt: null,
        },
      saveDay: saveDaySpy as JournalGateway['saveDay'],
      addSection: addSectionSpy as JournalGateway['addSection'],
      deleteSection: async () => daysByDate['2026-12-21']!,
      deleteDay: async () => undefined,
      listDates: async () => ['2026-12-21', '2026-12-20'],
      search: async () => [],
      exportMd: async () => ({ canceled: true, outputPath: null, exportedFiles: 0 }),
      exportZip: async () => ({ canceled: true, outputPath: null, exportedFiles: 0 }),
      listReferenceables: async () => [],
    };

    await TestBed.configureTestingModule({
      imports: [JournalEditorComponent],
      providers: [
        { provide: JOURNAL_GATEWAY, useValue: gatewayStub },
        {
          provide: USER_CONFIG_GATEWAY,
          useValue: {
            get: async () =>
              createDefaultUserConfig({
                username: 'Gabriel',
                sectionSeparator: '_____',
                onboardingCompleted: true,
              }),
            update: async () =>
              createDefaultUserConfig({
                username: 'Gabriel',
                sectionSeparator: '_____',
                onboardingCompleted: true,
              }),
          },
        },
        {
          provide: VAULT_GATEWAY,
          useValue: {
            getStatus: async () => ({
              hasVault: true,
              vaultPath: '/tmp/Mi-Boveda',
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
          },
        },
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders blocks by default and turns only the clicked block into raw markdown editor', async () => {
    const fixture = TestBed.createComponent(JournalEditorComponent);
    fixture.componentRef.setInput('date', '2026-12-21');
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    fixture.detectChanges();
    await fixture.componentInstance.loadDate('2026-12-21', false);
    fixture.detectChanges();

    expect(fixture.componentInstance.activeBlockIndex()).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="active-block-textarea"]')).toBeNull();

    fixture.componentInstance.requestEditBlock(2);
    fixture.detectChanges();
    expect(fixture.componentInstance.activeBlockIndex()).toBe(2);
    expect(fixture.nativeElement.querySelector('[data-testid="active-block-textarea"]')).not.toBeNull();
  });

  it('TF-I2-02: debounces saveDay for 5000ms after editing a block', async () => {
    const fixture = TestBed.createComponent(JournalEditorComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('date', '2026-12-21');
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    await component.ngOnInit();
    await component.loadDate('2026-12-21', false);

    component.onBlockChange(2, 'Parrafo actualizado');
    component.onBlockChange(2, 'Parrafo actualizado 2');

    await vi.advanceTimersByTimeAsync(4999);
    expect(saveDaySpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(saveDaySpy).toHaveBeenCalledTimes(1);
    expect(saveDaySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        date: '2026-12-21',
        rawMarkdown: expect.stringContaining('Parrafo actualizado 2'),
      }),
    );
  });

  it('locks past journal behind permission modal and passes allowPastEdit: true once confirmed', async () => {
    const fixture = TestBed.createComponent(JournalEditorComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('date', '2026-12-20');
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    await component.ngOnInit();
    await component.loadDate('2026-12-20', false);
    fixture.detectChanges();

    expect(component.isPastLocked()).toBe(true);

    component.requestEditBlock(2);
    fixture.detectChanges();
    expect(component.pendingPastAction()).not.toBeNull();
    expect(component.activeBlockIndex()).toBeNull();

    component.confirmPastEdit();
    fixture.detectChanges();
    expect(component.isPastLocked()).toBe(false);
    expect(component.activeBlockIndex()).toBe(2);

    component.onBlockChange(2, 'Nota pasada corregida');
    await vi.advanceTimersByTimeAsync(5000);
    expect(saveDaySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        date: '2026-12-20',
        allowPastEdit: true,
      }),
    );
  });

  it('cancels pending 5000ms autosave and clears content when active day is discarded', async () => {
    const fixture = TestBed.createComponent(JournalEditorComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('date', '2026-12-21');
    fixture.componentRef.setInput('todayDate', '2026-12-21');
    await component.ngOnInit();
    await component.loadDate('2026-12-21', false);

    component.onBlockChange(2, 'Texto antes de borrar');
    component.discardDate('2026-12-21');

    expect(component.rawMarkdown()).toBe('');
    expect(component.blocks()).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(5000);
    expect(saveDaySpy).not.toHaveBeenCalled();
  });
});
