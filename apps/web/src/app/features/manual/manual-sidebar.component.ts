import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LineIconComponent } from '../../shared/ui/line-icon.component';
import type { ManualGroupId, ManualGroupMeta } from './manual-content.data';

@Component({
  selector: 'app-manual-sidebar',
  standalone: true,
  imports: [FormsModule, LineIconComponent],
  host: { class: 'flex h-full shrink-0' },
  template: `
    @if (!collapsed()) {
      <aside
        data-testid="manual-sidebar"
        class="relative flex h-full w-64 shrink-0 flex-col border-r border-[var(--border-divider)] bg-[var(--bg-sidebar)]"
      >
        <!-- Header matching JournalSidebarComponent -->
        <div class="flex h-10 shrink-0 items-center justify-between px-3">
          <span class="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {{ indexLabel() }}
          </span>
          <button
            type="button"
            data-testid="manual-sidebar-collapse"
            (click)="toggleCollapse.emit()"
            [title]="toggleTooltip()"
            class="cursor-pointer rounded p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-3.5 w-3.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15 6l-6 6 6 6" />
            </svg>
          </button>
        </div>

        <!-- Quick filter input -->
        <div class="shrink-0 px-2.5 pt-2 pb-2">
          <div class="relative flex items-center">
            <app-line-icon
              name="search"
              [size]="13"
              class="pointer-events-none absolute left-2.5 text-[var(--text-muted)]"
            />
            <input
              type="text"
              data-testid="manual-sidebar-search"
              [ngModel]="searchQuery()"
              (ngModelChange)="searchQuery.set($event)"
              [placeholder]="searchPlaceholder()"
              class="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] py-1.5 pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-color)] focus:outline-none"
            />
            @if (searchQuery()) {
              <button
                type="button"
                (click)="searchQuery.set('')"
                class="absolute right-2 cursor-pointer text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label="Clear filter"
              >
                <app-line-icon name="close" [size]="12" />
              </button>
            }
          </div>
        </div>

        <!-- Accordion navigation groups -->
        <nav class="flex-1 space-y-2 overflow-y-auto px-2 pb-4" aria-label="Manual index">
          @if (filteredGroups().length === 0) {
            <p class="px-2 py-4 text-center text-xs text-[var(--text-muted)]">
              {{ emptySearch() }}
            </p>
          } @else {
            @for (group of filteredGroups(); track group.id) {
              <div class="space-y-0.5">
                <button
                  type="button"
                  (click)="toggleGroup(group.id)"
                  class="flex w-full cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-left text-[11px] font-semibold text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                >
                  <span class="truncate">{{ group.title }}</span>
                  <app-line-icon
                    name="chevron-right"
                    [size]="13"
                    class="transition-transform duration-150"
                    [class.rotate-90]="isGroupOpen(group.id)"
                  />
                </button>

                @if (isGroupOpen(group.id)) {
                  <ul class="space-y-0.5 pl-2">
                    @for (section of group.sections; track section.id) {
                      <li>
                        <button
                          type="button"
                          [attr.data-testid]="'manual-nav-' + section.id"
                          (click)="selectSection.emit(section.id)"
                          [class.bg-[var(--bg-elevated)]]="activeSectionId() === section.id"
                          [class.text-[var(--accent-color)]]="activeSectionId() === section.id"
                          [class.text-[var(--text-muted)]]="activeSectionId() !== section.id"
                          class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                        >
                          <span class="truncate">{{ section.title }}</span>
                          <span class="shrink-0 font-mono text-[9px] uppercase opacity-70">
                            {{ section.badge }}
                          </span>
                        </button>
                      </li>
                    }
                  </ul>
                }
              </div>
            }
          }
        </nav>
      </aside>
    }
  `,
})
export class ManualSidebarComponent {
  readonly groups = input<ReadonlyArray<ManualGroupMeta>>([]);
  readonly activeSectionId = input<string>('system-overview');
  readonly collapsed = input<boolean>(false);
  readonly indexLabel = input<string>('ÍNDICE');
  readonly searchPlaceholder = input<string>('Filtrar secciones...');
  readonly emptySearch = input<string>('Sin secciones que coincidan.');
  readonly toggleTooltip = input<string>('Mostrar u ocultar índice');

  readonly selectSection = output<string>();
  readonly toggleCollapse = output<void>();

  readonly searchQuery = signal('');
  private readonly closedGroups = signal<Set<ManualGroupId>>(new Set());

  readonly filteredGroups = computed(() => {
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) {
      return this.groups();
    }

    return this.groups()
      .map((group) => ({
        ...group,
        sections: group.sections.filter(
          (section) =>
            section.title.toLowerCase().includes(q) ||
            section.summary.toLowerCase().includes(q) ||
            section.keywords.some((kw) => kw.toLowerCase().includes(q)),
        ),
      }))
      .filter((group) => group.sections.length > 0);
  });

  isGroupOpen(groupId: ManualGroupId): boolean {
    if (this.searchQuery().trim().length > 0) {
      return true;
    }
    return !this.closedGroups().has(groupId);
  }

  toggleGroup(groupId: ManualGroupId): void {
    this.closedGroups.update((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }
}
