import { Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type {
  GoalStatus,
  GoalWithProgress,
  HabitAnalyticsSummary,
  HabitDayItem,
  HabitDefinition,
  HeatmapCell,
  StateAnalyticsSeries,
  StateDayItem,
  StateDefinition,
} from '@cadenze/shared';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { ActivityRingsComponent, type ActivityRingItem } from '../../shared/ui/activity-rings.component';
import { FloatingInputComponent } from '../../shared/ui/floating-input.component';
import { HoldButtonComponent } from '../../shared/ui/hold-button.component';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import { SegmentedTabsComponent, type SegmentedTabItem } from '../../shared/ui/segmented-tabs.component';
import { GoalCardComponent } from '../goals/goal-card.component';
import { HabitCardComponent } from '../habits/habit-card.component';
import { StateCardComponent } from '../states/state-card.component';
import { MANUAL_CONTENT, type ManualSectionMeta } from './manual-content.data';
import { ManualSidebarComponent } from './manual-sidebar.component';

interface ShortcutRow {
  label: string;
  desc: string;
  keys: string[];
}

interface ShortcutGroupView {
  title: string;
  rows: ShortcutRow[];
}

function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function shiftDateKey(base: Date, offsetDays: number): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays);
  return formatDateKey(d);
}

@Component({
  selector: 'app-manual-page',
  standalone: true,
  imports: [
    ManualSidebarComponent,
    LineIconComponent,
    ActivityRingsComponent,
    HabitCardComponent,
    StateCardComponent,
    GoalCardComponent,
    HoldButtonComponent,
    SegmentedTabsComponent,
    FloatingInputComponent,
  ],
  host: { class: 'flex h-full min-w-0 flex-1 flex-col overflow-hidden' },
  template: `
    <div class="flex h-full w-full overflow-hidden bg-transparent">
      <app-manual-sidebar
        [groups]="content().groups"
        [activeSectionId]="activeSectionId()"
        [collapsed]="!shortcuts.leftSidebarOpen()"
        [indexLabel]="content().indexLabel"
        [searchPlaceholder]="content().searchPlaceholder"
        [emptySearch]="content().emptySearch"
        [toggleTooltip]="content().toggleIndexTooltip + ' (' + shortcuts.modKeyLabel + 'B)'"
        (selectSection)="scrollToSection($event)"
        (toggleCollapse)="shortcuts.toggleLeftSidebar()"
      />

      <div
        #scrollContainer
        (scroll)="onContentScroll()"
        class="glass-canvas flex-1 overflow-y-auto rounded-tl-2xl border-l border-t border-[var(--border-divider)] bg-[var(--bg-primary)] px-6 py-8 md:px-10"
      >
        <div class="mx-auto max-w-5xl space-y-14 pb-20">
          <!-- Hero -->
          <header class="bento-card space-y-3 p-6 md:p-8">
            <p class="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-color)]">
              {{ content().heroEyebrow }}
            </p>
            <h1 class="text-2xl font-bold tracking-tight text-[var(--text-primary)] md:text-3xl">
              {{ content().heroTitle }}
            </h1>
            <p class="max-w-3xl text-sm leading-relaxed text-[var(--text-muted)]">
              {{ content().heroSubtitle }}
            </p>
            <div class="flex flex-wrap gap-2 pt-2">
              @for (group of content().groups; track group.id) {
                <button
                  type="button"
                  (click)="scrollToSection(group.sections[0].id)"
                  class="glass-control cursor-pointer rounded-lg px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
                >
                  {{ group.title }}
                </button>
              }
            </div>
          </header>

          <!-- ==================== BLOQUE 1: SISTEMA AL COMPLETO ==================== -->
          <section id="system-overview" class="scroll-mt-6 space-y-5">
            <div class="space-y-1">
              <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-color)]">
                {{ content().groups[0].title }}
              </span>
              <h2 class="text-xl font-bold text-[var(--text-primary)]">
                {{ sectionMeta('system-overview').title }}
              </h2>
              <p class="text-sm text-[var(--text-muted)]">
                {{ sectionMeta('system-overview').summary }}
              </p>
            </div>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (card of content().system.overviewCards; track card.title) {
                <article class="bento-card space-y-1.5 p-4">
                  <h3 class="text-sm font-bold text-[var(--text-primary)]">{{ card.title }}</h3>
                  <p class="text-xs leading-relaxed text-[var(--text-muted)]">{{ card.body }}</p>
                </article>
              }
            </div>

            <div class="glass-card flex flex-wrap items-center gap-2 rounded-2xl p-4">
              @for (step of content().system.overviewFlow; track step; let last = $last) {
                <span class="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
                  {{ step }}
                </span>
                @if (!last) {
                  <span class="font-mono text-xs text-[var(--accent-color)]">↔</span>
                }
              }
            </div>

            <div class="rounded-2xl border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/15 p-4">
              <p class="text-xs font-bold text-[var(--accent-color)]">
                {{ content().system.overviewXai.title }}
              </p>
              <ul class="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]/90">
                @for (point of content().system.overviewXai.points; track point) {
                  <li class="flex gap-2">
                    <span class="text-[var(--accent-color)]">•</span>
                    <span>{{ point }}</span>
                  </li>
                }
              </ul>
            </div>
          </section>

          <section id="system-vault" class="scroll-mt-6 space-y-4">
            <div class="space-y-1">
              <h2 class="text-xl font-bold text-[var(--text-primary)]">
                {{ content().system.vaultTitle }}
              </h2>
              <p class="text-sm text-[var(--text-muted)]">
                {{ sectionMeta('system-vault').summary }}
              </p>
            </div>

            <div class="glass-card overflow-hidden rounded-2xl">
              <ul class="divide-y divide-[var(--border-divider)]">
                @for (entry of content().system.vaultEntries; track entry.path) {
                  <li class="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <code class="shrink-0 font-mono text-[11px] font-semibold text-[var(--accent-color)]">
                      {{ entry.path }}
                    </code>
                    <div class="sm:text-right">
                      <p class="text-xs font-semibold text-[var(--text-primary)]">{{ entry.role }}</p>
                      <p class="text-[11px] text-[var(--text-muted)]">{{ entry.detail }}</p>
                    </div>
                  </li>
                }
              </ul>
            </div>
          </section>

          <section id="system-rules" class="scroll-mt-6 space-y-4">
            <div class="space-y-1">
              <h2 class="text-xl font-bold text-[var(--text-primary)]">
                {{ content().system.rulesTitle }}
              </h2>
              <p class="text-sm text-[var(--text-muted)]">
                {{ sectionMeta('system-rules').summary }}
              </p>
            </div>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (rule of content().system.rules; track rule.title) {
                <article class="bento-card space-y-1.5 p-4">
                  <div class="flex items-center gap-2">
                    <span class="h-2 w-2 rounded-full bg-[var(--accent-color)]"></span>
                    <h3 class="text-xs font-bold text-[var(--text-primary)]">{{ rule.title }}</h3>
                  </div>
                  <p class="text-xs leading-relaxed text-[var(--text-muted)]">{{ rule.body }}</p>
                </article>
              }
            </div>
          </section>

          <!-- ==================== BLOQUE 2: PÁGINAS Y COMPONENTES ==================== -->
          <!-- Diario -->
          <section id="page-dashboard" class="scroll-mt-6 space-y-4 border-t border-[var(--border-divider)] pt-10">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="space-y-1">
                <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-color)]">
                  {{ content().groups[1].title }}
                </span>
                <h2 class="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                  <app-line-icon name="journal" [size]="20" class="text-[var(--accent-color)]" />
                  <span>{{ sectionMeta('page-dashboard').title }}</span>
                </h2>
              </div>
              <span class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                {{ content().pages.dashboard.route }} · {{ shortcuts.modKeyLabel }}1
              </span>
            </div>

            <p class="text-sm leading-relaxed text-[var(--text-muted)]">
              {{ content().pages.dashboard.intro }}
            </p>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (item of content().pages.dashboard.bullets; track item.title) {
                <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <h3 class="text-xs font-bold text-[var(--text-primary)]">{{ item.title }}</h3>
                  <p class="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{{ item.body }}</p>
                </div>
              }
            </div>

            <div class="bento-card space-y-4 p-5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                    {{ content().pages.dashboard.demoTitle }}
                  </h3>
                  <p class="text-[11px] text-[var(--text-muted)]">
                    {{ content().pages.dashboard.demoCaption }}
                  </p>
                </div>
                <div class="flex flex-wrap gap-1.5">
                  <span class="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                    ✓ {{ content().pages.dashboard.badges.saved }}
                  </span>
                  <span class="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] text-amber-300">
                    {{ content().pages.dashboard.badges.readonly }}
                  </span>
                  <span class="rounded-full border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/25 px-2 py-0.5 font-mono text-[10px] text-[var(--accent-color)]">
                    {{ content().pages.dashboard.badges.unlocked }}
                  </span>
                </div>
              </div>

              <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div
                  class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-journal)] p-4"
                  style="font-family: var(--journal-font)"
                >
                  <p class="font-mono text-[11px] font-semibold text-[var(--accent-color)]">
                    18:45 {{ activeSeparator() }}
                  </p>
                  <h4 class="mt-2 text-base font-semibold text-[var(--text-primary)]">
                    {{ content().pages.dashboard.sampleHeading }}
                  </h4>
                  <p class="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {{ content().pages.dashboard.sampleBody }}
                  </p>
                  <p class="mt-2 font-mono text-[11px] text-[var(--accent-color)]">
                    {{ content().pages.dashboard.sampleTags }}
                  </p>
                </div>

                <div class="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-sidebar)] p-4">
                  <app-activity-rings class="w-full" [rings]="demoRings()" [size]="56" [compact]="true" />
                </div>
              </div>
            </div>

            <div class="rounded-2xl border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/15 p-4">
              <p class="text-xs font-bold text-[var(--accent-color)]">
                {{ content().pages.dashboard.xai.title }}
              </p>
              <ul class="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]/90">
                @for (point of content().pages.dashboard.xai.points; track point) {
                  <li class="flex gap-2">
                    <span class="text-[var(--accent-color)]">•</span>
                    <span>{{ point }}</span>
                  </li>
                }
              </ul>
            </div>
          </section>

          <!-- Hábitos -->
          <section id="page-habits" class="scroll-mt-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                <app-line-icon name="habits" [size]="20" class="text-[var(--accent-color)]" />
                <span>{{ sectionMeta('page-habits').title }}</span>
              </h2>
              <span class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                {{ content().pages.habits.route }} · {{ shortcuts.modKeyLabel }}2
              </span>
            </div>

            <p class="text-sm leading-relaxed text-[var(--text-muted)]">
              {{ content().pages.habits.intro }}
            </p>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (item of content().pages.habits.bullets; track item.title) {
                <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <h3 class="text-xs font-bold text-[var(--text-primary)]">{{ item.title }}</h3>
                  <p class="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{{ item.body }}</p>
                </div>
              }
            </div>

            <div class="bento-card space-y-4 p-5">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  {{ content().pages.habits.demoTitle }}
                </h3>
                <p class="text-[11px] text-[var(--text-muted)]">
                  {{ content().pages.habits.demoCaption }}
                </p>
              </div>

              <!-- 2 tarjetas reales HabitCardComponent -->
              <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                <app-habit-card
                  [item]="demoBooleanHabitItem()"
                  [summary]="demoBooleanHabitSummary()"
                  heatmapRange="WEEK"
                  [selectedDate]="todayKey"
                  [todayDate]="todayKey"
                  (toggleBoolean)="demoBooleanCompleted.set($event)"
                />

                <app-habit-card
                  [item]="demoDiscreteHabitItem()"
                  [summary]="demoDiscreteHabitSummary()"
                  heatmapRange="WEEK"
                  [selectedDate]="todayKey"
                  [todayDate]="todayKey"
                  (changeValue)="demoDiscreteValue.set($event)"
                />
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-3">
                <div class="min-w-0">
                  @if (demoHoldMessage()) {
                    <p class="font-mono text-xs text-[var(--accent-color)]">
                      ✓ {{ content().pages.habits.holdConfirmed }}
                    </p>
                  } @else {
                    <p class="text-xs text-[var(--text-muted)]">
                      {{ content().pages.habits.holdLabel }}
                    </p>
                  }
                </div>
                <app-hold-button
                  testId="manual-hold-demo"
                  [label]="content().pages.habits.holdLabel"
                  (confirmed)="onDemoHoldConfirmed()"
                />
              </div>
            </div>

            <div class="rounded-2xl border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/15 p-4">
              <p class="text-xs font-bold text-[var(--accent-color)]">
                {{ content().pages.habits.xai.title }}
              </p>
              <ul class="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]/90">
                @for (point of content().pages.habits.xai.points; track point) {
                  <li class="flex gap-2">
                    <span class="text-[var(--accent-color)]">•</span>
                    <span>{{ point }}</span>
                  </li>
                }
              </ul>
            </div>
          </section>

          <!-- Estados -->
          <section id="page-states" class="scroll-mt-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                <app-line-icon name="states" [size]="20" class="text-[var(--accent-color)]" />
                <span>{{ sectionMeta('page-states').title }}</span>
              </h2>
              <span class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                {{ content().pages.states.route }} · {{ shortcuts.modKeyLabel }}3
              </span>
            </div>

            <p class="text-sm leading-relaxed text-[var(--text-muted)]">
              {{ content().pages.states.intro }}
            </p>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (item of content().pages.states.bullets; track item.title) {
                <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <h3 class="text-xs font-bold text-[var(--text-primary)]">{{ item.title }}</h3>
                  <p class="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{{ item.body }}</p>
                </div>
              }
            </div>

            <div class="bento-card space-y-4 p-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                    {{ content().pages.states.demoTitle }}
                  </h3>
                  <p class="text-[11px] text-[var(--text-muted)]">
                    {{ content().pages.states.demoCaption }}
                  </p>
                </div>

                <div class="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    data-testid="manual-state-omit-btn"
                    (click)="demoStateValue.set(null)"
                    class="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    {{ content().pages.states.omitBtn }}
                  </button>
                  <button
                    type="button"
                    data-testid="manual-state-zero-btn"
                    (click)="demoStateValue.set(0)"
                    class="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
                  >
                    {{ content().pages.states.setZeroBtn }}
                  </button>
                  <button
                    type="button"
                    (click)="demoStateValue.set(7.5)"
                    class="cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]"
                  >
                    {{ content().pages.states.restoreBtn }}
                  </button>
                </div>
              </div>

              <!-- Tarjeta real StateCardComponent -->
              <app-state-card
                [item]="demoStateItem()"
                [series]="demoStateSeries()"
                chartRange="WEEK"
                [selectedDate]="todayKey"
                [todayDate]="todayKey"
                (changeValue)="demoStateValue.set($event)"
              />

              <div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 py-2.5 font-mono text-[11px]">
                <span class="text-[var(--text-muted)]">{{ content().pages.states.comparisonTitle }}</span>
                <span class="text-[var(--accent-color)]">{{ content().pages.states.omitMath }}</span>
                <span class="text-[var(--text-primary)]">{{ content().pages.states.zeroMath }}</span>
              </div>
            </div>

            <div class="rounded-2xl border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/15 p-4">
              <p class="text-xs font-bold text-[var(--accent-color)]">
                {{ content().pages.states.xai.title }}
              </p>
              <ul class="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]/90">
                @for (point of content().pages.states.xai.points; track point) {
                  <li class="flex gap-2">
                    <span class="text-[var(--accent-color)]">•</span>
                    <span>{{ point }}</span>
                  </li>
                }
              </ul>
            </div>
          </section>

          <!-- Metas -->
          <section id="page-goals" class="scroll-mt-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                <app-line-icon name="goals" [size]="20" class="text-[var(--accent-color)]" />
                <span>{{ sectionMeta('page-goals').title }}</span>
              </h2>
              <span class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                {{ content().pages.goals.route }} · {{ shortcuts.modKeyLabel }}4
              </span>
            </div>

            <p class="text-sm leading-relaxed text-[var(--text-muted)]">
              {{ content().pages.goals.intro }}
            </p>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (item of content().pages.goals.bullets; track item.title) {
                <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <h3 class="text-xs font-bold text-[var(--text-primary)]">{{ item.title }}</h3>
                  <p class="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{{ item.body }}</p>
                </div>
              }
            </div>

            <div class="bento-card space-y-4 p-5">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                    {{ content().pages.goals.demoTitle }}
                  </h3>
                  <p class="text-[11px] text-[var(--text-muted)]">
                    {{ content().pages.goals.demoCaption }}
                  </p>
                </div>
                <div class="w-44 shrink-0">
                  <app-segmented-tabs
                    size="sm"
                    [tabs]="goalDemoViewTabs()"
                    [activeId]="demoGoalViewMode()"
                    (selectTab)="demoGoalViewMode.set($event === 'board' ? 'board' : 'list')"
                  />
                </div>
              </div>

              <!-- Leyenda visual fiel de los 4 estados reales -->
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                @for (st of content().pages.goals.states; track st.id) {
                  <div
                    class="rounded-xl border-[1.5px] bg-[var(--bg-primary)] p-3"
                    [style.border-color]="st.id === 'COMPLETED' ? 'var(--accent-color)' : 'var(--border-subtle)'"
                    [class.omitted-pattern]="st.id === 'DRAFT'"
                  >
                    <div class="flex items-center gap-2">
                      <span
                        class="h-2.5 w-2.5 rounded-full"
                        [style.background-color]="st.id === 'ABANDONED' ? '#EEE3E1' : st.id === 'DRAFT' ? 'rgba(238,227,225,0.35)' : 'var(--accent-color)'"
                      ></span>
                      <p class="text-xs font-bold text-[var(--text-primary)]">{{ st.label }}</p>
                    </div>
                    <p class="mt-1 text-[11px] leading-snug text-[var(--text-muted)]">{{ st.desc }}</p>
                  </div>
                }
              </div>

              <!-- Tarjetas reales GoalCardComponent -->
              <div
                class="grid grid-cols-1 gap-4 md:grid-cols-2"
                [class.xl:grid-cols-4]="demoGoalViewMode() === 'board'"
              >
                @for (goalItem of demoGoalItems(); track goalItem.goal.id) {
                  <app-goal-card
                    [item]="goalItem"
                    [viewMode]="demoGoalViewMode()"
                    (toggleMilestone)="onToggleDemoGoalMilestone($event)"
                    (transition)="onTransitionDemoGoal($event)"
                  />
                }
              </div>
            </div>

            <div class="rounded-2xl border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/15 p-4">
              <p class="text-xs font-bold text-[var(--accent-color)]">
                {{ content().pages.goals.xai.title }}
              </p>
              <ul class="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]/90">
                @for (point of content().pages.goals.xai.points; track point) {
                  <li class="flex gap-2">
                    <span class="text-[var(--accent-color)]">•</span>
                    <span>{{ point }}</span>
                  </li>
                }
              </ul>
            </div>
          </section>

          <!-- Analítica -->
          <section id="page-analytics" class="scroll-mt-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                <app-line-icon name="analytics" [size]="20" class="text-[var(--accent-color)]" />
                <span>{{ sectionMeta('page-analytics').title }}</span>
              </h2>
              <span class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                {{ content().pages.analytics.route }} · {{ shortcuts.modKeyLabel }}5
              </span>
            </div>

            <p class="text-sm leading-relaxed text-[var(--text-muted)]">
              {{ content().pages.analytics.intro }}
            </p>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (item of content().pages.analytics.bullets; track item.title) {
                <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <h3 class="text-xs font-bold text-[var(--text-primary)]">{{ item.title }}</h3>
                  <p class="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{{ item.body }}</p>
                </div>
              }
            </div>

            <div class="bento-card space-y-4 p-5">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  {{ content().pages.analytics.demoTitle }}
                </h3>
                <p class="text-[11px] text-[var(--text-muted)]">
                  {{ content().pages.analytics.demoCaption }}
                </p>
              </div>

              <div class="space-y-2">
                <p class="font-mono text-[10px] text-[var(--text-muted)]">{{ content().pages.analytics.gridLegend }}</p>
                <div class="grid grid-cols-6 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                  <div class="col-span-2 flex h-12 items-center justify-center rounded-lg border border-[var(--accent-color)]/45 bg-[var(--surface-aux)]/25 font-mono text-[10px] text-[var(--accent-color)]">
                    2×1
                  </div>
                  <div class="col-span-4 flex h-12 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] font-mono text-[10px] text-[var(--text-primary)]">
                    4×1
                  </div>
                  <div class="col-span-3 flex h-14 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-card)] font-mono text-[10px] text-[var(--text-primary)]">
                    3×2
                  </div>
                  <div class="col-span-1 flex h-14 items-center justify-center rounded-lg border border-dashed border-[var(--border-subtle)] font-mono text-[9px] text-[var(--text-muted)]/50">
                    ∅
                  </div>
                  <div class="col-span-2 flex h-14 items-center justify-center rounded-lg border border-[var(--accent-color)]/45 bg-[var(--surface-aux)]/25 font-mono text-[10px] text-[var(--accent-color)]">
                    2×2
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
                @for (mode of content().pages.analytics.resizeModes; track mode.title) {
                  <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3">
                    <p class="font-mono text-[11px] font-semibold text-[var(--accent-color)]">{{ mode.title }}</p>
                    <p class="mt-0.5 text-[11px] text-[var(--text-muted)]">{{ mode.body }}</p>
                  </div>
                }
              </div>

              <div class="space-y-2 border-t border-[var(--border-divider)] pt-3">
                <p class="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  {{ content().pages.analytics.graphLegendTitle }}
                </p>
                <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  @for (node of content().pages.analytics.graphLegend; track node.title) {
                    <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2.5">
                      <p class="text-xs font-semibold text-[var(--text-primary)]">{{ node.title }}</p>
                      <p class="mt-0.5 text-[11px] text-[var(--text-muted)]">{{ node.body }}</p>
                    </div>
                  }
                </div>
              </div>
            </div>

            <div class="rounded-2xl border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/15 p-4">
              <p class="text-xs font-bold text-[var(--accent-color)]">
                {{ content().pages.analytics.xai.title }}
              </p>
              <ul class="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]/90">
                @for (point of content().pages.analytics.xai.points; track point) {
                  <li class="flex gap-2">
                    <span class="text-[var(--accent-color)]">•</span>
                    <span>{{ point }}</span>
                  </li>
                }
              </ul>
            </div>
          </section>

          <!-- Ajustes y Perfil -->
          <section id="page-settings" class="scroll-mt-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                <app-line-icon name="settings" [size]="20" class="text-[var(--accent-color)]" />
                <span>{{ sectionMeta('page-settings').title }}</span>
              </h2>
              <span class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-muted)]">
                {{ content().pages.settings.route }} · {{ shortcuts.modKeyLabel }},
              </span>
            </div>

            <p class="text-sm leading-relaxed text-[var(--text-muted)]">
              {{ content().pages.settings.intro }}
            </p>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              @for (item of content().pages.settings.bullets; track item.title) {
                <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                  <h3 class="text-xs font-bold text-[var(--text-primary)]">{{ item.title }}</h3>
                  <p class="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{{ item.body }}</p>
                </div>
              }
            </div>

            <div class="bento-card flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between">
              <div class="flex-1 space-y-2">
                <h3 class="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  {{ content().pages.settings.demoTitle }}
                </h3>
                <p class="text-[11px] text-[var(--text-muted)]">
                  {{ content().pages.settings.demoCaption }}
                </p>
                <div class="flex flex-wrap items-center gap-3 pt-1">
                  <app-floating-input
                    class="w-56"
                    [label]="content().pages.settings.inputLabel"
                    testId="manual-floating-demo"
                    [monoValue]="true"
                    [value]="demoSeparator()"
                    (valueChange)="demoSeparator.set($event)"
                  />
                  <div class="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 font-mono text-xs text-[var(--accent-color)]">
                    {{ content().pages.settings.inputHint }} 14:30 {{ demoSeparator() || '_' }}
                  </div>
                </div>
              </div>

              <button
                type="button"
                (click)="goToSettings()"
                style="background-color: var(--accent-color); color: var(--bg-primary)"
                class="h-[40px] shrink-0 cursor-pointer rounded-xl px-4 text-xs font-bold transition-transform active:scale-[0.98]"
              >
                {{ content().pages.settings.openSettingsBtn }}
              </button>
            </div>

            <div class="rounded-2xl border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/15 p-4">
              <p class="text-xs font-bold text-[var(--accent-color)]">
                {{ content().pages.settings.xai.title }}
              </p>
              <ul class="mt-2 space-y-1.5 text-xs leading-relaxed text-[var(--text-primary)]/90">
                @for (point of content().pages.settings.xai.points; track point) {
                  <li class="flex gap-2">
                    <span class="text-[var(--accent-color)]">•</span>
                    <span>{{ point }}</span>
                  </li>
                }
              </ul>
            </div>
          </section>

          <!-- ==================== BLOQUE 3: COMANDOS Y AJUSTES ==================== -->
          <section id="commands-palette" class="scroll-mt-6 space-y-4 border-t border-[var(--border-divider)] pt-10">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="space-y-1">
                <span class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-color)]">
                  {{ content().groups[2].title }}
                </span>
                <h2 class="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                  <app-line-icon name="search" [size]="20" class="text-[var(--accent-color)]" />
                  <span>{{ sectionMeta('commands-palette').title }}</span>
                </h2>
              </div>
              <button
                type="button"
                (click)="shortcuts.openCommandPalette()"
                class="flex cursor-pointer items-center gap-2 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
              >
                <span>{{ content().commands.openPaletteBtn }}</span>
                <span class="kbd-key">{{ shortcuts.modKeyLabel }}K</span>
              </button>
            </div>

            <p class="text-sm leading-relaxed text-[var(--text-muted)]">
              {{ content().commands.intro }}
            </p>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
              @for (item of content().commands.paletteBullets; track item.title) {
                <div class="bento-card p-4">
                  <h3 class="text-xs font-bold text-[var(--text-primary)]">{{ item.title }}</h3>
                  <p class="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">{{ item.body }}</p>
                </div>
              }
            </div>
          </section>

          <section id="commands-shortcuts" class="scroll-mt-6 space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="flex items-center gap-2 text-xl font-bold text-[var(--text-primary)]">
                <app-line-icon name="keyboard" [size]="20" class="text-[var(--accent-color)]" />
                <span>{{ sectionMeta('commands-shortcuts').title }}</span>
              </h2>
              <button
                type="button"
                (click)="shortcuts.toggleShortcutsModal()"
                class="flex cursor-pointer items-center gap-2 rounded-lg border-[1.5px] border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-color)]"
              >
                <span>{{ content().commands.openShortcutsBtn }}</span>
                <span class="kbd-key">{{ shortcuts.modKeyLabel }}/</span>
              </button>
            </div>

            <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
              @for (group of shortcutGroups(); track group.title) {
                <div class="bento-card space-y-2.5 p-4">
                  <h3 class="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-color)]">
                    {{ group.title }}
                  </h3>
                  <ul class="space-y-2">
                    @for (row of group.rows; track row.label) {
                      <li class="flex items-start justify-between gap-2 border-b border-[var(--border-divider)] pb-2 last:border-b-0 last:pb-0">
                        <div class="min-w-0">
                          <p class="text-xs font-semibold text-[var(--text-primary)]">{{ row.label }}</p>
                          <p class="text-[11px] text-[var(--text-muted)]">{{ row.desc }}</p>
                        </div>
                        <div class="flex shrink-0 gap-1">
                          @for (k of row.keys; track k) {
                            <span class="kbd-key">{{ k }}</span>
                          }
                        </div>
                      </li>
                    }
                  </ul>
                </div>
              }
            </div>
          </section>

          <section id="commands-settings-ref" class="scroll-mt-6 space-y-5">
            <h2 class="text-xl font-bold text-[var(--text-primary)]">
              {{ sectionMeta('commands-settings-ref').title }}
            </h2>

            <div class="space-y-2">
              <h3 class="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ content().commands.controlsTitle }}
              </h3>
              <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                @for (ctrl of content().commands.controls; track ctrl.title) {
                  <div class="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3">
                    <p class="font-mono text-xs font-semibold text-[var(--accent-color)]">{{ ctrl.title }}</p>
                    <p class="mt-0.5 text-xs text-[var(--text-muted)]">{{ ctrl.body }}</p>
                  </div>
                }
              </div>
            </div>

            <div class="space-y-2">
              <h3 class="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {{ content().commands.settingsTableTitle }}
              </h3>
              <div class="overflow-x-auto rounded-2xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-card)]">
                <table class="w-full min-w-[540px] border-collapse text-left text-xs">
                  <thead class="border-b border-[var(--border-subtle)] bg-[var(--bg-sidebar)] font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                    <tr>
                      <th class="px-4 py-2.5">{{ content().commands.settingsTableHeaders.key }}</th>
                      <th class="px-4 py-2.5">{{ content().commands.settingsTableHeaders.setting }}</th>
                      <th class="px-4 py-2.5">{{ content().commands.settingsTableHeaders.values }}</th>
                      <th class="px-4 py-2.5">{{ content().commands.settingsTableHeaders.effect }}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-[var(--border-divider)]">
                    @for (row of content().commands.settingsRows; track row.key) {
                      <tr>
                        <td class="px-4 py-2.5 font-mono text-[11px] font-semibold text-[var(--accent-color)]">
                          {{ row.key }}
                        </td>
                        <td class="px-4 py-2.5 font-medium text-[var(--text-primary)]">
                          {{ row.label }}
                        </td>
                        <td class="px-4 py-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                          {{ row.values }}
                        </td>
                        <td class="px-4 py-2.5 text-[var(--text-muted)]">
                          {{ row.effect }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  `,
})
export class ManualPageComponent {
  private readonly router = inject(Router);
  private readonly userConfigStore = inject(UserConfigStoreService);
  readonly i18n = inject(I18nService);
  readonly shortcuts = inject(KeyboardShortcutsService);

  @ViewChild('scrollContainer') private scrollContainer?: ElementRef<HTMLDivElement>;

  private readonly now = new Date();
  readonly todayKey = formatDateKey(this.now);
  private readonly todayDay = this.now.getDate();
  private readonly deadlineAhead = shiftDateKey(this.now, 14);
  private readonly startBehind = shiftDateKey(this.now, -10);
  private readonly createdIso = new Date(this.now.getTime() - 20 * 86_400_000).toISOString();

  readonly activeSectionId = signal('system-overview');

  // Estado aislado para las tarjetas reales de demostración (no escribe en la bóveda)
  readonly demoBooleanCompleted = signal(true);
  readonly demoDiscreteValue = signal(6);
  readonly demoHoldMessage = signal(false);
  readonly demoStateValue = signal<number | null>(7.5);
  readonly demoGoalViewMode = signal<'list' | 'board'>('list');
  readonly demoMilestoneFlags = signal<boolean[]>([true, true, false]);
  readonly demoMilestoneStatus = signal<GoalStatus>('ACTIVE');
  readonly demoHabitGoalStatus = signal<GoalStatus>('ACTIVE');
  readonly demoStateGoalStatus = signal<GoalStatus>('ACTIVE');
  readonly demoAbandonedGoalStatus = signal<GoalStatus>('ABANDONED');
  readonly demoSeparator = signal('---');

  readonly content = computed(() => MANUAL_CONTENT[this.i18n.language()]);
  readonly activeSeparator = computed(
    () => this.userConfigStore.config()?.sectionSeparator ?? '_',
  );

  // ---------- Diario: ActivityRings ----------
  readonly demoRings = computed((): ActivityRingItem[] => {
    const labels = this.content().pages.dashboard.ringLabels;
    return [
      { label: labels.habits, valueText: '4/5', percent: 80, color: 'var(--brand-series-1)' },
      { label: labels.states, valueText: '3/4', percent: 75, color: 'var(--brand-series-2)' },
      { label: labels.goals, valueText: '67%', percent: 67, color: 'var(--brand-series-3)' },
    ];
  });

  // ---------- Hábitos: HabitCardComponent reales ----------
  private readonly demoBooleanHabit = computed((): HabitDefinition => ({
    id: '00000000-0000-4000-8000-000000000001',
    name: this.content().pages.habits.booleanHabitName,
    modality: 'BOOLEAN',
    recurrence: 'DAILY',
    targetThreshold: 1,
    heatmapRange: 'WEEK',
    archived: false,
    createdAt: this.createdIso,
  }));

  readonly demoBooleanHabitItem = computed((): HabitDayItem => {
    const completed = this.demoBooleanCompleted();
    return {
      habit: this.demoBooleanHabit(),
      entry: { day: this.todayDay, completed, value: completed ? 1 : 0 },
      monthlyStats: {
        completedDays: completed ? 11 : 10,
        totalVolume: completed ? 11 : 10,
        adherenceRate: completed ? 82 : 74,
        currentStreak: completed ? 5 : 4,
        maxStreak: 9,
      },
    };
  });

  readonly demoBooleanHabitSummary = computed((): HabitAnalyticsSummary => {
    const completed = this.demoBooleanCompleted();
    const cells: HeatmapCell[] = [-6, -5, -4, -3, -2, -1, 0].map((offset) => {
      const date = shiftDateKey(this.now, offset);
      const isToday = offset === 0;
      const done = isToday ? completed : offset !== -4;
      return { date, completed: done, value: done ? 1 : 0, level: done ? 4 : 0 };
    });
    return {
      habit: this.demoBooleanHabit(),
      currentStreak: completed ? 5 : 4,
      maxStreak: 9,
      totalCompletedDays: cells.filter((c) => c.completed).length,
      consistencyRate: completed ? 86 : 71,
      monthlyHeatmap: cells,
      annualHeatmap: cells,
      allEntries: cells,
    };
  });

  private readonly demoDiscreteHabit = computed((): HabitDefinition => ({
    id: '00000000-0000-4000-8000-000000000002',
    name: this.content().pages.habits.discreteHabitName,
    modality: 'DISCRETE',
    recurrence: 'DAILY',
    targetThreshold: 8,
    unit: this.content().pages.habits.discreteUnit,
    heatmapRange: 'WEEK',
    archived: false,
    createdAt: this.createdIso,
  }));

  readonly demoDiscreteHabitItem = computed((): HabitDayItem => {
    const val = Math.max(0, this.demoDiscreteValue());
    const completed = val >= 8;
    return {
      habit: this.demoDiscreteHabit(),
      entry: { day: this.todayDay, completed, value: val },
      monthlyStats: {
        completedDays: completed ? 7 : 6,
        totalVolume: 48 + val,
        adherenceRate: completed ? 78 : 65,
        currentStreak: completed ? 3 : 2,
        maxStreak: 6,
      },
    };
  });

  readonly demoDiscreteHabitSummary = computed((): HabitAnalyticsSummary => {
    const todayVal = Math.max(0, this.demoDiscreteValue());
    const historyValues = [8, 6, 9, 4, 8, 7, todayVal];
    const cells: HeatmapCell[] = historyValues.map((value, idx) => {
      const date = shiftDateKey(this.now, idx - 6);
      const ratio = Math.min(1, value / 8);
      const level = value === 0 ? 0 : Math.max(1, Math.min(4, Math.ceil(ratio * 4)));
      return { date, completed: value >= 8, value, level };
    });
    return {
      habit: this.demoDiscreteHabit(),
      currentStreak: todayVal >= 8 ? 3 : 2,
      maxStreak: 6,
      totalCompletedDays: cells.filter((c) => c.completed).length,
      consistencyRate: Math.round((cells.filter((c) => c.completed).length / cells.length) * 100),
      monthlyHeatmap: cells,
      annualHeatmap: cells,
      allEntries: cells,
    };
  });

  // ---------- Estados: StateCardComponent real ----------
  private readonly demoStateDef = computed((): StateDefinition => ({
    id: '00000000-0000-4000-8000-000000000010',
    name: this.content().pages.states.stateName,
    minScale: 0,
    maxScale: 10,
    decimalPlaces: 1,
    unit: 'pts',
    chartRange: 'WEEK',
    archived: false,
    createdAt: this.createdIso,
  }));

  readonly demoStateSeries = computed((): StateAnalyticsSeries => {
    const current = this.demoStateValue();
    const rawValues: Array<number | null> = [8, 6.5, null, 7, 5.5, 8.5, current];
    const points = rawValues.map((value, idx) => ({
      date: shiftDateKey(this.now, idx - 6),
      value,
    }));
    const numeric = rawValues.filter((v): v is number => v !== null);
    const avg = numeric.length > 0 ? numeric.reduce((a, b) => a + b, 0) / numeric.length : null;
    return {
      state: this.demoStateDef(),
      points,
      overallStats: {
        recordedDays: numeric.length,
        average: avg !== null ? Math.round(avg * 10) / 10 : null,
        min: numeric.length > 0 ? Math.min(...numeric) : null,
        max: numeric.length > 0 ? Math.max(...numeric) : null,
      },
      linkedGoals: [],
    };
  });

  readonly demoStateItem = computed((): StateDayItem => {
    const val = this.demoStateValue();
    return {
      state: this.demoStateDef(),
      entry: { day: this.todayDay, value: val },
      monthlyStats: this.demoStateSeries().overallStats,
    };
  });

  // ---------- Metas: GoalCardComponent reales ----------
  readonly goalDemoViewTabs = computed((): SegmentedTabItem[] => {
    const tabs = this.content().pages.goals.viewTabs;
    return [
      { id: 'list', label: tabs.list },
      { id: 'board', label: tabs.board },
    ];
  });

  readonly demoGoalItems = computed((): GoalWithProgress[] => {
    const sg = this.content().pages.goals.sampleGoals;
    const flags = this.demoMilestoneFlags();
    const doneCount = flags.filter(Boolean).length;
    const milestonePct = Math.round((doneCount / Math.max(1, flags.length)) * 100);
    const milestoneStatus: GoalStatus =
      this.demoMilestoneStatus() === 'ABANDONED' || this.demoMilestoneStatus() === 'DRAFT'
        ? this.demoMilestoneStatus()
        : milestonePct >= 100
          ? 'COMPLETED'
          : 'ACTIVE';

    return [
      {
        goal: {
          id: '00000000-0000-4000-8000-000000000101',
          title: sg.milestoneTitle,
          description: sg.milestoneDesc,
          status: milestoneStatus,
          recurrence: 'NONE',
          computationType: 'MILESTONES',
          startDate: this.startBehind,
          deadline: this.deadlineAhead,
          milestones: sg.milestones.map((title, idx) => ({
            id: `00000000-0000-4000-8000-00000000020${idx}`,
            title,
            completed: Boolean(flags[idx]),
          })),
          milestonePeriodCompletions: {},
          targetDirection: 'AT_LEAST',
          createdAt: this.createdIso,
        },
        overallProgress: milestonePct,
        currentMetricValue: doneCount,
        targetMetricValue: flags.length,
        completedMilestones: doneCount,
        totalMilestones: flags.length,
        linkedEntityName: null,
        linkedEntityUnit: null,
      },
      {
        goal: {
          id: '00000000-0000-4000-8000-000000000102',
          title: sg.habitTitle,
          description: sg.habitDesc,
          status: this.demoHabitGoalStatus(),
          recurrence: 'NONE',
          computationType: 'HABIT_ACCUMULATION',
          startDate: this.startBehind,
          deadline: this.deadlineAhead,
          milestones: [],
          milestonePeriodCompletions: {},
          linkedHabitId: '00000000-0000-4000-8000-000000000001',
          targetMetricValue: 12,
          targetDirection: 'AT_LEAST',
          createdAt: this.createdIso,
        },
        overallProgress: 67,
        currentMetricValue: 8,
        targetMetricValue: 12,
        completedMilestones: 0,
        totalMilestones: 0,
        linkedEntityName: sg.habitEntity,
        linkedEntityUnit: '',
      },
      {
        goal: {
          id: '00000000-0000-4000-8000-000000000103',
          title: sg.stateTitle,
          description: sg.stateDesc,
          status: this.demoStateGoalStatus(),
          recurrence: 'NONE',
          computationType: 'STATE_TRACKING',
          startDate: this.startBehind,
          deadline: this.deadlineAhead,
          milestones: [],
          milestonePeriodCompletions: {},
          linkedStateId: '00000000-0000-4000-8000-000000000010',
          targetMetricValue: 7.5,
          targetDirection: 'AT_LEAST',
          createdAt: this.createdIso,
        },
        overallProgress: 84,
        currentMetricValue: 6.3,
        targetMetricValue: 7.5,
        completedMilestones: 0,
        totalMilestones: 0,
        linkedEntityName: sg.stateEntity,
        linkedEntityUnit: 'pts',
      },
      {
        goal: {
          id: '00000000-0000-4000-8000-000000000104',
          title: sg.abandonedTitle,
          description: sg.abandonedDesc,
          status: this.demoAbandonedGoalStatus(),
          recurrence: 'NONE',
          computationType: 'MILESTONES',
          startDate: this.startBehind,
          deadline: this.deadlineAhead,
          milestones: [],
          milestonePeriodCompletions: {},
          targetDirection: 'AT_LEAST',
          createdAt: this.createdIso,
        },
        overallProgress: 35,
        currentMetricValue: 1,
        targetMetricValue: 3,
        completedMilestones: 1,
        totalMilestones: 3,
        linkedEntityName: null,
        linkedEntityUnit: null,
      },
    ];
  });

  // ---------- Atajos ----------
  readonly shortcutGroups = computed((): ShortcutGroupView[] => {
    const mod = this.shortcuts.modKeyLabel;
    const t = this.i18n.t().ui;
    return [
      {
        title: t.shortcutsGroupNav,
        rows: [
          { label: t.shortcutNavDashboard, desc: t.shortcutNavDashboardDesc, keys: [mod, '1'] },
          { label: t.shortcutNavHabits, desc: t.shortcutNavHabitsDesc, keys: [mod, '2'] },
          { label: t.shortcutNavStates, desc: t.shortcutNavStatesDesc, keys: [mod, '3'] },
          { label: t.shortcutNavGoals, desc: t.shortcutNavGoalsDesc, keys: [mod, '4'] },
          { label: t.shortcutNavAnalytics, desc: t.shortcutNavAnalyticsDesc, keys: [mod, '5'] },
          { label: t.shortcutNavManual, desc: t.shortcutNavManualDesc, keys: [mod, '6'] },
          { label: t.shortcutNavSettings, desc: t.shortcutNavSettingsDesc, keys: [mod, ','] },
        ],
      },
      {
        title: t.shortcutsGroupJournal,
        rows: [
          { label: t.shortcutNewSection, desc: t.shortcutNewSectionDesc, keys: [mod, '⇧', 'N'] },
          { label: t.shortcutToggleLeft, desc: t.shortcutToggleLeftDesc, keys: [mod, 'B'] },
          { label: t.shortcutToggleRight, desc: t.shortcutToggleRightDesc, keys: [mod, 'I'] },
        ],
      },
      {
        title: t.shortcutsGroupSystem,
        rows: [
          { label: t.shortcutPalette, desc: t.shortcutPaletteDesc, keys: [mod, 'K'] },
          { label: t.shortcutHelp, desc: t.shortcutHelpDesc, keys: [mod, '/'] },
          { label: t.shortcutEscape, desc: t.shortcutEscapeDesc, keys: ['ESC'] },
        ],
      },
    ];
  });

  private readonly allSections = computed((): ManualSectionMeta[] =>
    this.content().groups.flatMap((group) => group.sections),
  );

  sectionMeta(id: string): ManualSectionMeta {
    return (
      this.allSections().find((s) => s.id === id) ?? {
        id,
        groupId: 'system',
        title: id,
        badge: '',
        summary: '',
        keywords: [],
      }
    );
  }

  scrollToSection(sectionId: string): void {
    this.activeSectionId.set(sectionId);
    const el = this.scrollContainer?.nativeElement.querySelector<HTMLElement>(`#${sectionId}`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  onContentScroll(): void {
    const container = this.scrollContainer?.nativeElement;
    if (!container) return;
    const threshold = container.scrollTop + 120;
    let current = this.allSections()[0]?.id ?? 'system-overview';

    for (const section of this.allSections()) {
      const el = container.querySelector<HTMLElement>(`#${section.id}`);
      if (el && el.offsetTop <= threshold) {
        current = section.id;
      }
    }
    this.activeSectionId.set(current);
  }

  onDemoHoldConfirmed(): void {
    this.demoHoldMessage.set(true);
    setTimeout(() => this.demoHoldMessage.set(false), 2500);
  }

  onToggleDemoGoalMilestone(event: { goalId: string; milestoneId: string; completed: boolean }): void {
    if (event.goalId !== '00000000-0000-4000-8000-000000000101') return;
    const index = Number(event.milestoneId.slice(-1));
    if (!Number.isInteger(index) || index < 0 || index > 2) return;
    this.demoMilestoneFlags.update((flags) =>
      flags.map((val, idx) => (idx === index ? event.completed : val)),
    );
  }

  onTransitionDemoGoal(event: { id: string; nextStatus: GoalStatus }): void {
    if (event.id.endsWith('101')) this.demoMilestoneStatus.set(event.nextStatus);
    if (event.id.endsWith('102')) this.demoHabitGoalStatus.set(event.nextStatus);
    if (event.id.endsWith('103')) this.demoStateGoalStatus.set(event.nextStatus);
    if (event.id.endsWith('104')) this.demoAbandonedGoalStatus.set(event.nextStatus);
  }

  goToSettings(): void {
    void this.router.navigate(['/settings']);
  }
}
