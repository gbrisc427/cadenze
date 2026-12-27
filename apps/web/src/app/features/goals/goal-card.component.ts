import { Component, computed, inject, input, output, signal } from '@angular/core';
import type { GoalStatus, GoalWithProgress } from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { LineIconComponent, type LineIconName } from '../../shared/ui/line-icon.component';
import { RollingNumberComponent } from '../../shared/ui/rolling-number.component';
import { complianceTextColor } from '../../shared/utils/telemetry-colors';

const RING_RADIUS = 17;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

@Component({
  selector: 'app-goal-card',
  standalone: true,
  imports: [LineIconComponent, RollingNumberComponent],
  host: { '[class]': 'fillHeight() ? "block h-full" : "block shrink-0"' },
  template: `
    <article
      class="glass-card @container group relative flex flex-col overflow-hidden rounded-2xl"
      [class.h-full]="fillHeight()"
      [class.p-3]="compactWidget()"
      [class.p-4]="!compactWidget()"
      [style.border-color]="item().goal.status === 'COMPLETED' ? 'var(--accent-color)' : null"
      [class.omitted-pattern]="item().goal.status === 'DRAFT'"
      [class.opacity-85]="dragging()"
      [class.scale-[0.99]]="dragging()"
      [class.shadow-xl]="dragging()"
      [class.ring-2]="dragging()"
      [class.ring-[var(--accent-color)]]="dragging()"
    >
      <!-- Cabecera: anillo de progreso en vivo + titulo + countdown + acciones -->
      <div
        class="flex gap-3"
        [class.items-start]="viewMode() === 'board'"
        [class.items-center]="viewMode() !== 'board'"
      >
        <div class="relative flex h-11 w-11 shrink-0 items-center justify-center">
          <svg viewBox="0 0 44 44" class="h-11 w-11 -rotate-90">
            <circle
              cx="22"
              cy="22"
              [attr.r]="ringRadius"
              fill="none"
              stroke="rgba(238,227,225,0.12)"
              stroke-width="4.5"
            />
            <circle
              cx="22"
              cy="22"
              [attr.r]="ringRadius"
              fill="none"
              [attr.stroke]="item().goal.status === 'ABANDONED' ? 'var(--text-primary)' : 'var(--accent-color)'"
              stroke-width="4.5"
              stroke-linecap="round"
              [attr.stroke-dasharray]="ringCircumference"
              [attr.stroke-dashoffset]="ringDashOffset()"
              class="transition-[stroke-dashoffset] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          </svg>
          <span
            class="absolute font-mono text-[10px] font-bold"
            [style.color]="progressColor()"
          >
            <app-rolling-number [value]="roundedProgress()" suffix="%" [suffixScale]="0.75" />
          </span>
        </div>

        <div class="min-w-0 flex-1">
          <div class="flex items-start gap-1.5">
            <span
              class="mt-0.5 cursor-grab text-[var(--text-muted)] opacity-0 transition-opacity duration-150 group-hover:opacity-100 active:cursor-grabbing"
              [title]="i18n.t().habits.dragToReorder"
            >
              <app-line-icon name="drag" [size]="12" />
            </span>
            <h4
              class="text-sm font-bold text-[var(--text-primary)]"
              [class.truncate]="viewMode() !== 'board'"
              [class.break-words]="viewMode() === 'board'"
              [class.leading-snug]="viewMode() === 'board'"
            >
              {{ item().goal.title }}
            </h4>
          </div>
          <div class="mt-1.5 flex flex-wrap items-center gap-1.5">
            @if (viewMode() !== 'board') {
              <span
                class="shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider"
                [class]="statusBadgeClass()"
              >
                {{ statusLabel() }}
              </span>
            }
            @if (isRecurring()) {
              <span
                data-testid="goal-recurrence-badge"
                class="shrink-0 rounded-md bg-[var(--surface-aux)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[var(--accent-color)]"
              >
                {{ recurrenceBadgeLabel() }}
              </span>
            }
            <span
              class="glass-control group/date relative inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold"
              [style.color]="isOverdue() ? 'var(--accent-color)' : 'var(--text-muted)'"
            >
              <app-line-icon name="calendar" [size]="10" />
              @if (isRecurring()) {
                <span>↻ {{ countdownLabel() }}</span>
              } @else {
                <span>{{ countdownLabel() }}</span>
              }
              <span class="glass-tooltip pointer-events-none absolute bottom-full left-1/2 z-40 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-primary)] opacity-0 transition-opacity duration-150 group-hover/date:opacity-100">
                {{ dateRangeTooltip() }}
              </span>
            </span>
            @if (periodStreak() > 0) {
              <span
                data-testid="goal-streak-badge"
                class="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-[var(--surface-aux)] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[var(--text-primary)]"
              >
                <app-line-icon
                  name="flame"
                  [size]="10"
                  [animated]="item().periodProgress?.completed ?? false"
                  [style.color]="(item().periodProgress?.completed ?? false) ? 'var(--accent-color)' : 'var(--text-muted)'"
                />
                {{ periodStreak() }}{{ periodStreakUnit() }}
              </span>
            }
            @if (viewMode() === 'board') {
              <button
                type="button"
                (click)="expanded.set(!expanded())"
                [attr.aria-expanded]="expanded()"
                data-testid="goal-board-expand-btn"
                class="glass-control inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <span
                  class="inline-flex transition-transform duration-200"
                  [class.rotate-90]="!expanded()"
                  [class.-rotate-90]="expanded()"
                >
                  <app-line-icon name="chevron-right" [size]="11" />
                </span>
              </button>
            }
          </div>
        </div>

        @if (showActions()) {
          <div class="pointer-events-none flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:pointer-events-auto group-hover:opacity-100">
          <button
            type="button"
            (click)="edit.emit(item())"
            [title]="i18n.t().goals.editGoal"
            class="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="edit" [size]="13" />
          </button>
          <button
            type="button"
            (click)="remove.emit(item())"
            [title]="i18n.t().goals.deleteConfirm"
            class="cursor-pointer rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <app-line-icon name="trash" [size]="13" />
          </button>
        </div>
        }
      </div>

      @if (viewMode() !== 'board') {
        @if (compactWidget()) {
          @if (item().goal.description) {
            <p class="mt-1.5 line-clamp-1 text-[11px] text-[var(--text-muted)]">
              {{ item().goal.description }}
            </p>
          }
        } @else {
          <p class="mt-2.5 min-h-[3.25rem] break-words text-[11px] leading-relaxed text-[var(--text-muted)]">
            {{ item().goal.description || '' }}
          </p>
        }
      }

      <!-- Bloque inferior alineado (progreso + acciones en modo Lista) -->
      <div [class]="compactWidget() ? 'mt-2 flex min-h-0 flex-1 flex-col overflow-hidden' : 'mt-auto'">
        <!-- Cuerpo segun mecanismo de computo -->
        @if (item().goal.computationType === 'MILESTONES' && item().goal.milestones.length > 0) {
          <div [class]="compactWidget() ? 'mt-1.5 flex min-h-0 flex-1 flex-col gap-1.5 overflow-hidden' : 'mt-3 space-y-2'">
            @if (viewMode() !== 'board') {
              <div class="flex items-center justify-between gap-2 font-mono text-[10px]">
                <span class="inline-flex min-w-0 items-center gap-1.5 text-[var(--text-muted)]">
                  <app-line-icon name="goals" [size]="12" />
                  <span>{{ metricSummary() }}</span>
                </span>
                <button
                  type="button"
                  (click)="expanded.set(!expanded())"
                  [attr.aria-expanded]="expanded()"
                  data-testid="goal-list-expand-btn"
                  class="glass-control inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <span
                    class="inline-flex transition-transform duration-200"
                    [class.rotate-90]="!expanded()"
                    [class.-rotate-90]="expanded()"
                  >
                    <app-line-icon name="chevron-right" [size]="11" />
                  </span>
                </button>
              </div>
            }
            <!-- Barra segmentada por hito -->
            <div class="flex items-center gap-1">
              @for (milestone of item().goal.milestones; track milestone.id) {
                <span
                  class="h-2 flex-1 rounded-full transition-colors duration-[220ms]"
                  [style.background-color]="milestone.completed ? (item().goal.status === 'ABANDONED' ? 'var(--text-primary)' : 'var(--accent-color)') : 'rgba(238,227,225,0.12)'"
                ></span>
              }
            </div>

            @if (expanded()) {
              <ul
                [class]="compactWidget()
                  ? 'grid min-h-0 flex-1 grid-cols-1 content-start gap-x-2 gap-y-0.5 overflow-hidden @[340px]:grid-cols-2'
                  : 'space-y-1'"
              >
                @for (milestone of item().goal.milestones; track milestone.id) {
                  <li>
                    <button
                      type="button"
                      (click)="toggleMilestone.emit({ goalId: item().goal.id, milestoneId: milestone.id, completed: !milestone.completed })"
                      [class]="compactWidget()
                        ? 'flex w-full cursor-pointer items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-[11px] transition-colors hover:bg-[var(--bg-elevated)]'
                        : 'flex w-full cursor-pointer items-start gap-2 rounded-lg px-1.5 py-1 text-left text-[11px] transition-colors hover:bg-[var(--bg-elevated)]'"
                    >
                      <span
                        class="flex h-4 w-4 shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors duration-[180ms]"
                        [class.mt-0.5]="!compactWidget()"
                        [style.border-color]="milestone.completed ? 'var(--accent-color)' : 'var(--border-strong)'"
                        [style.background-color]="milestone.completed ? 'var(--accent-color)' : 'transparent'"
                        [style.color]="'var(--bg-primary)'"
                      >
                        @if (milestone.completed) {
                          <app-line-icon name="check" [size]="11" [strokeWidth]="3" />
                        }
                      </span>
                      <span
                        class="min-w-0 leading-snug transition-colors"
                        [class.truncate]="compactWidget()"
                        [class.break-words]="!compactWidget()"
                        [class.line-through]="milestone.completed"
                        [class.text-[var(--text-muted)]]="milestone.completed"
                        [class.text-[var(--text-primary)]]="!milestone.completed"
                      >
                        {{ milestone.title }}
                      </span>
                    </button>
                  </li>
                }
              </ul>
            }
          </div>
        } @else if (item().goal.computationType === 'HABIT_ACCUMULATION') {
          <div class="mt-3 space-y-1.5">
            @if (viewMode() !== 'board' || expanded()) {
              <div class="flex items-start justify-between gap-2 font-mono text-[10px]">
                <span class="inline-flex min-w-0 items-start gap-1.5 text-[var(--text-muted)]">
                  <span class="mt-0.5 shrink-0">
                    <app-line-icon name="habits" [size]="12" />
                  </span>
                  <span class="break-words leading-snug">{{ metricSummary() }}</span>
                </span>
              </div>
            }
            <div
              class="flex items-center"
              [class.gap-1]="habitSegments().length <= 20"
              [class.gap-[2px]]="habitSegments().length > 20"
            >
              @for (filled of habitSegments(); track $index) {
                <span
                  class="h-2 flex-1 rounded-full transition-colors duration-[220ms]"
                  [style.background-color]="filled ? (item().goal.status === 'ABANDONED' ? 'var(--text-primary)' : 'var(--accent-color)') : 'rgba(238,227,225,0.12)'"
                ></span>
              }
            </div>
          </div>
        } @else {
          <div class="mt-3 space-y-1.5">
            @if (viewMode() !== 'board' || expanded()) {
              <div class="flex items-start justify-between gap-2 font-mono text-[10px]">
                <span class="inline-flex min-w-0 items-start gap-1.5 text-[var(--text-muted)]">
                  <span class="mt-0.5 shrink-0">
                    <app-line-icon [name]="computationIcon()" [size]="12" />
                  </span>
                  <span class="break-words leading-snug">{{ metricSummary() }}</span>
                </span>
              </div>
            }
            <div class="h-2.5 w-full overflow-hidden rounded-full bg-[rgba(238,227,225,0.1)]">
              <div
                class="h-full rounded-full transition-all duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                [style.background-color]="item().goal.status === 'ABANDONED' ? 'var(--text-primary)' : 'var(--accent-color)'"
                [style.width.%]="item().overallProgress"
              ></div>
            </div>
          </div>
        }

        <!-- Accion principal + menu compacto secundario (solo en modo Lista) -->
        @if (viewMode() !== 'board' && !compactWidget()) {
          <div class="mt-3 flex items-center justify-between gap-2 border-t-[1.5px] border-[var(--border-subtle)] pt-2.5">
            @if (primaryAction(); as primary) {
              <button
                type="button"
                (click)="onTransition(primary.nextStatus)"
                class="glass-control cursor-pointer rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-primary)] hover:border-[var(--accent-color)] hover:bg-[var(--accent-color)] hover:text-[var(--bg-primary)]"
              >
                {{ primary.label }}
              </button>
            }

            @if (secondaryActions().length > 0) {
              <div class="relative">
                <button
                  type="button"
                  (click)="menuOpen.set(!menuOpen())"
                  [title]="i18n.t().goals.moreActions"
                  class="glass-control flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <app-line-icon name="more" [size]="14" />
                </button>

                @if (menuOpen()) {
                  <div
                    class="glass-popover absolute bottom-8 right-0 z-20 min-w-[120px] rounded-xl p-1"
                  >
                    @for (action of secondaryActions(); track action.nextStatus) {
                      <button
                        type="button"
                        (click)="onTransition(action.nextStatus)"
                        class="flex w-full cursor-pointer items-center rounded-lg px-2.5 py-1.5 text-left text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)]"
                      >
                        {{ action.label }}
                      </button>
                    }
                  </div>
                }
              </div>
            }
          </div>
        }
      </div>
    </article>
  `,
})
export class GoalCardComponent {
  readonly i18n = inject(I18nService);
  readonly item = input.required<GoalWithProgress>();
  readonly dragging = input<boolean>(false);
  readonly showActions = input<boolean>(true);
  readonly compactWidget = input<boolean>(false);
  readonly fillHeight = input<boolean>(true);
  readonly viewMode = input<'board' | 'list'>('list');

  readonly edit = output<GoalWithProgress>();
  readonly remove = output<GoalWithProgress>();
  readonly toggleMilestone = output<{ goalId: string; milestoneId: string; completed: boolean }>();
  readonly transition = output<{ id: string; nextStatus: GoalStatus }>();

  readonly menuOpen = signal(false);
  readonly expanded = signal(false);
  readonly ringRadius = RING_RADIUS;
  readonly ringCircumference = RING_CIRCUMFERENCE;

  readonly roundedProgress = computed(() => Math.round(this.item().overallProgress));
  readonly progressColor = computed(() => complianceTextColor(this.roundedProgress()));

  readonly habitSegments = computed((): boolean[] => {
    const target = Math.max(1, Math.round(this.item().targetMetricValue ?? 1));
    const current = Math.max(0, this.item().currentMetricValue ?? 0);
    if (target <= 60) {
      const filledCount = Math.floor(current);
      return Array.from({ length: target }, (_, i) => i < filledCount);
    }
    const maxSegments = 60;
    const filledCount = Math.round((Math.min(current, target) / target) * maxSegments);
    return Array.from({ length: maxSegments }, (_, i) => i < filledCount);
  });

  readonly ringDashOffset = computed(() => {
    const pct = Math.max(0, Math.min(100, this.item().overallProgress));
    return RING_CIRCUMFERENCE * (1 - pct / 100);
  });

  readonly computationIcon = computed((): LineIconName => {
    switch (this.item().goal.computationType) {
      case 'HABIT_ACCUMULATION':
        return 'habits';
      case 'STATE_TRACKING':
        return 'states';
      case 'MILESTONES':
        return 'goals';
    }
  });

  readonly isRecurring = computed(
    () => (this.item().goal.recurrence ?? 'NONE') !== 'NONE',
  );

  readonly recurrenceBadgeLabel = computed(() => {
    const t = this.i18n.t().goals;
    return this.item().goal.recurrence === 'MONTHLY' ? t.periodMonthBadge : t.periodWeekBadge;
  });

  readonly periodStreak = computed(() => this.item().periodProgress?.currentStreak ?? 0);

  readonly periodStreakUnit = computed(() => {
    const t = this.i18n.t().habits;
    return this.item().goal.recurrence === 'MONTHLY' ? t.streakUnitMonth : t.streakUnitWeek;
  });

  readonly effectiveDeadline = computed(
    () => this.item().goal.deadline ?? this.item().periodProgress?.periodEnd ?? null,
  );

  readonly dateRangeTooltip = computed(() => {
    const p = this.item().periodProgress;
    if (this.isRecurring() && p) {
      return `${p.periodStart} → ${p.periodEnd}`;
    }
    return `${this.item().goal.startDate} → ${this.item().goal.deadline ?? ''}`;
  });

  readonly daysRemaining = computed(() => {
    const due = this.effectiveDeadline();
    if (!due) return 0;
    const [y, m, d] = due.split('-').map(Number);
    if (!y || !m || !d) return 0;
    const dueUtc = Date.UTC(y, m - 1, d);
    const now = new Date();
    const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((dueUtc - todayUtc) / 86_400_000);
  });

  readonly isOverdue = computed(
    () =>
      !this.isRecurring() &&
      this.daysRemaining() < 0 &&
      this.item().goal.status !== 'COMPLETED' &&
      this.item().goal.status !== 'ABANDONED',
  );

  readonly countdownLabel = computed(() => {
    const days = this.daysRemaining();
    const t = this.i18n.t().goals;
    if (days === 0) return t.dueToday;
    if (days < 0) return `${t.overdueDays} ${Math.abs(days)}${t.daysLeft}`;
    return `${days}${t.daysLeft}`;
  });

  readonly statusLabel = computed(() => {
    const t = this.i18n.t().goals;
    switch (this.item().goal.status) {
      case 'DRAFT':
        return t.statusDraft;
      case 'ACTIVE':
        return t.statusActive;
      case 'COMPLETED':
        return t.statusCompleted;
      case 'ABANDONED':
        return t.statusAbandoned;
    }
  });

  readonly statusBadgeClass = computed(() => {
    switch (this.item().goal.status) {
      case 'ACTIVE':
        return 'bg-[var(--accent-color)] text-[var(--bg-primary)]';
      case 'COMPLETED':
        return 'bg-[var(--surface-aux)] text-[var(--text-primary)]';
      case 'ABANDONED':
        return 'bg-[#EEE3E1] text-[var(--bg-primary)]';
      case 'DRAFT':
        return 'bg-[var(--bg-elevated)] text-[var(--text-muted)]';
    }
  });

  readonly metricSummary = computed(() => {
    const data = this.item();
    const t = this.i18n.t().goals;
    if (data.goal.computationType === 'MILESTONES') {
      return `${data.completedMilestones}/${data.totalMilestones} ${t.milestonesShort}`;
    }
    const entity =
      data.linkedEntityName ??
      (data.goal.computationType === 'HABIT_ACCUMULATION' ? t.typeHabit : t.typeState);
    const unit = data.linkedEntityUnit ? ` ${data.linkedEntityUnit}` : '';
    if (data.currentMetricValue === null) {
      return `${entity} · ${t.noDataYet}`;
    }
    const rule =
      data.goal.computationType === 'STATE_TRACKING'
        ? data.goal.targetDirection === 'AT_MOST'
          ? '≤'
          : '≥'
        : '/';
    return `${entity} · ${data.currentMetricValue} ${rule} ${data.targetMetricValue ?? ''}${unit}`;
  });

  readonly transitionActions = computed((): Array<{ nextStatus: GoalStatus; label: string }> => {
    const t = this.i18n.t().goals;
    switch (this.item().goal.status) {
      case 'DRAFT':
        if (this.item().overallProgress >= 100) {
          return [{ nextStatus: 'COMPLETED', label: t.completeAction }];
        }
        return [
          { nextStatus: 'ACTIVE', label: t.activateAction },
          { nextStatus: 'ABANDONED', label: t.abandonAction },
        ];
      case 'ACTIVE':
        return [
          { nextStatus: 'ABANDONED', label: t.abandonAction },
          { nextStatus: 'DRAFT', label: t.toDraftAction },
        ];
      case 'COMPLETED':
        return [{ nextStatus: 'DRAFT', label: t.toDraftAction }];
      case 'ABANDONED':
        return [
          { nextStatus: 'ACTIVE', label: t.activateAction },
          { nextStatus: 'DRAFT', label: t.toDraftAction },
        ];
    }
  });

  readonly primaryAction = computed(() => this.transitionActions()[0] ?? null);
  readonly secondaryActions = computed(() => this.transitionActions().slice(1));

  onTransition(nextStatus: GoalStatus): void {
    this.menuOpen.set(false);
    this.transition.emit({ id: this.item().goal.id, nextStatus });
  }
}
