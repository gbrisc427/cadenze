import { Component, OnInit, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { StateDayItem, StateDefinition } from '@cadenze/shared';
import { STATE_GATEWAY } from '../../core/gateways/state.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { DatePickerComponent } from '../../shared/ui/date-picker.component';
import { LiquidCreateComponent } from '../../shared/ui/liquid-create.component';
import { StateDeleteModalComponent } from './state-delete-modal.component';
import { StateFormModalComponent, type StateFormPayload } from './state-form-modal.component';
import { StateRowComponent } from './state-row.component';

@Component({
  selector: 'app-state-panel',
  standalone: true,
  imports: [
    DatePickerComponent,
    FormsModule,
    LiquidCreateComponent,
    StateRowComponent,
    StateFormModalComponent,
    StateDeleteModalComponent,
  ],
  host: { class: 'relative flex min-h-0 flex-1 flex-col' },
  template: `
    @if (!embedded()) {
      <div class="flex shrink-0 items-center gap-2 border-b-[1.5px] border-[var(--border-subtle)] px-3 py-2">
        <app-date-picker
          class="min-w-0 flex-1"
          [value]="selectedDate()"
          [max]="todayDate()"
          [fullWidth]="true"
          align="right"
          (valueChange)="onDateChange($event)"
        />
      </div>
    }

    @if (errorMessage()) {
      <p class="shrink-0 px-3 pt-2 text-[10px] text-[var(--text-primary)]">{{ errorMessage() }}</p>
    }

    <div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 pb-24">
      @if (items().length === 0) {
        <p class="py-4 text-center text-[11px] text-[var(--text-muted)]">
          {{ i18n.t().states.empty }}
        </p>
      } @else {
        @for (item of items(); track item.state.id) {
          <app-state-row
            [item]="item"
            (changeValue)="onLogValue(item.state.id, $event)"
            (edit)="openEditModal(item.state)"
            (remove)="pendingDeleteState.set(item.state)"
          />
        }
      }

      @if (archivedStates().length > 0) {
        <div class="pt-3">
          <button
            type="button"
            (click)="showArchived.set(!showArchived())"
            class="flex w-full cursor-pointer items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <span>{{ i18n.t().states.archivedLabel }} ({{ archivedStates().length }})</span>
            <span>{{ showArchived() ? '▾' : '▸' }}</span>
          </button>

          @if (showArchived()) {
            <ul class="mt-2 space-y-1.5">
              @for (archived of archivedStates(); track archived.id) {
                <li class="flex items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)]/40 px-2.5 py-1.5 text-[11px]">
                  <span class="truncate text-[var(--text-muted)]">{{ archived.name }}</span>
                  <button
                    type="button"
                    (click)="onRestoreState(archived.id)"
                    class="cursor-pointer font-mono text-[10px] text-[var(--accent-color)] hover:underline"
                  >
                    {{ i18n.t().states.restoreAction }}
                  </button>
                </li>
              }
            </ul>
          }
        </div>
      }
    </div>

    <!-- Creacion liquida inline estilo bencho.dev/blocks/liq-create -->
    <app-liquid-create
      [open]="createOpen()"
      [title]="i18n.t().states.newState"
      triggerTestId="state-add-btn"
      (openChange)="onCreateToggle($event)"
    >
      @if (createOpen()) {
        <app-state-form-modal
          [inline]="true"
          [saving]="formSaving()"
          [externalError]="formError()"
          (save)="onSaveState($event)"
          (cancel)="createOpen.set(false)"
        />
      }
    </app-liquid-create>

    @if (formModalOpen()) {
      <app-state-form-modal
        [state]="editingState()"
        [saving]="formSaving()"
        [externalError]="formError()"
        (save)="onSaveState($event)"
        (cancel)="closeFormModal()"
      />
    }

    @if (pendingDeleteState(); as target) {
      <app-state-delete-modal
        [state]="target"
        (archive)="onArchiveState(target.id)"
        (deleteForever)="onDeleteStateForever(target.id)"
        (cancel)="pendingDeleteState.set(null)"
      />
    }
  `,
})
export class StatePanelComponent implements OnInit {
  private readonly stateGateway = inject(STATE_GATEWAY);
  readonly i18n = inject(I18nService);
  private readonly sound = inject(SoundEffectsService);

  readonly date = input.required<string>();
  readonly todayDate = input.required<string>();
  readonly embedded = input<boolean>(false);
  readonly catalogChanged = output<void>();
  readonly pulseChanged = output<void>();

  readonly selectedDate = signal<string>('');
  readonly items = signal<StateDayItem[]>([]);
  readonly archivedStates = signal<StateDefinition[]>([]);
  readonly showArchived = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly createOpen = signal(false);
  readonly formModalOpen = signal(false);
  readonly formSaving = signal(false);
  readonly formError = signal<string | null>(null);
  readonly editingState = signal<StateDefinition | null>(null);
  readonly pendingDeleteState = signal<StateDefinition | null>(null);

  constructor() {
    effect(() => {
      const incoming = this.date();
      if (incoming && incoming !== this.selectedDate()) {
        this.selectedDate.set(incoming);
        void this.loadForDate(incoming);
      }
    });
  }

  async ngOnInit(): Promise<void> {
    if (!this.selectedDate()) {
      this.selectedDate.set(this.date());
    }
    await this.reloadAll();
  }

  async onDateChange(nextDate: string): Promise<void> {
    if (!nextDate) return;
    if (nextDate > this.todayDate()) {
      this.errorMessage.set(this.i18n.t().states.futureError);
      return;
    }

    this.errorMessage.set(null);
    this.selectedDate.set(nextDate);
    await this.loadForDate(nextDate);
  }

  onCreateToggle(open: boolean): void {
    this.formError.set(null);
    this.editingState.set(null);
    this.createOpen.set(open);
  }

  openCreateModal(): void {
    this.editingState.set(null);
    this.formError.set(null);
    this.createOpen.set(true);
  }

  openEditModal(state: StateDefinition): void {
    this.createOpen.set(false);
    this.editingState.set(state);
    this.formError.set(null);
    this.formModalOpen.set(true);
  }

  closeFormModal(): void {
    this.createOpen.set(false);
    this.formModalOpen.set(false);
    this.formError.set(null);
    this.editingState.set(null);
  }

  async onSaveState(payload: StateFormPayload): Promise<void> {
    this.formSaving.set(true);
    this.formError.set(null);
    try {
      if (payload.id) {
        await this.stateGateway.update({
          id: payload.id,
          name: payload.name,
          minScale: payload.minScale,
          maxScale: payload.maxScale,
          decimalPlaces: payload.decimalPlaces,
          unit: payload.unit ?? null,
        });
      } else {
        await this.stateGateway.create({
          name: payload.name,
          minScale: payload.minScale,
          maxScale: payload.maxScale,
          decimalPlaces: payload.decimalPlaces,
          unit: payload.unit,
        });
        this.sound.play('entity.create');
      }

      this.closeFormModal();
      await this.reloadAll();
      this.catalogChanged.emit();
    } catch (err) {
      this.sound.play('action.error');
      const message = err instanceof Error ? err.message : 'Error al guardar el estado.';
      this.formError.set(message);
    } finally {
      this.formSaving.set(false);
    }
  }

  async onLogValue(stateId: string, value: number | null): Promise<void> {
    this.errorMessage.set(null);
    try {
      const result = await this.stateGateway.logDay({
        stateId,
        date: this.selectedDate(),
        value,
      });
      this.sound.play(value === null ? 'state.clear' : 'state.record');
      this.items.set(result.items);
      this.pulseChanged.emit();
    } catch (err) {
      this.sound.play('action.error');
      const message = err instanceof Error ? err.message : '';
      this.errorMessage.set(
        message.includes('INVALID_STATE_VALUE')
          ? this.i18n.t().states.rangeError
          : this.i18n.t().states.futureError,
      );
    }
  }

  async onArchiveState(stateId: string): Promise<void> {
    await this.stateGateway.archive({ id: stateId });
    this.sound.play('entity.delete');
    this.pendingDeleteState.set(null);
    await this.reloadAll();
    this.catalogChanged.emit();
  }

  async onDeleteStateForever(stateId: string): Promise<void> {
    await this.stateGateway.delete({ id: stateId });
    this.sound.play('entity.delete');
    this.pendingDeleteState.set(null);
    await this.reloadAll();
    this.catalogChanged.emit();
  }

  async onRestoreState(stateId: string): Promise<void> {
    await this.stateGateway.update({ id: stateId, archived: false });
    await this.reloadAll();
    this.catalogChanged.emit();
  }

  private async reloadAll(): Promise<void> {
    await Promise.all([
      this.loadForDate(this.selectedDate()),
      this.loadArchived(),
    ]);
  }

  private async loadForDate(targetDate: string): Promise<void> {
    if (!targetDate) return;
    const result = await this.stateGateway.getDayLogs({ date: targetDate });
    this.items.set(result.items);
  }

  private async loadArchived(): Promise<void> {
    const all = await this.stateGateway.list({ includeArchived: true });
    this.archivedStates.set(all.filter((state) => state.archived));
  }
}
