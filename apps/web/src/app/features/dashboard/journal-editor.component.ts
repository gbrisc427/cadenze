import {
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  QueryList,
  ViewChildren,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DEFAULT_SECTION_SEPARATOR,
  MAX_JOURNAL_BYTES,
  type JournalExportRange,
  type JournalSectionMeta,
  type ReferenceableEntity,
} from '@cadenze/shared';
import { Subject, Subscription, debounceTime, distinctUntilChanged } from 'rxjs';
import { JOURNAL_GATEWAY } from '../../core/gateways/journal.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { MarkdownPreviewService } from '../../core/services/markdown-preview.service';
import { SoundEffectsService } from '../../core/services/sound-effects.service';
import { UserConfigStoreService } from '../../core/services/user-config-store.service';
import { VaultStoreService } from '../../core/services/vault-store.service';
import {
  joinBlocksToMarkdown,
  splitMarkdownIntoBlocks,
  type JournalBlock,
} from './journal-block-parser';
import { JournalPastEditModalComponent } from './journal-past-edit-modal.component';

type SaveStatus = 'saved' | 'dirty' | 'saving' | 'error';

type PendingAction =
  | { type: 'editBlock'; index: number }
  | { type: 'appendBlock' }
  | { type: 'addSection' }
  | { type: 'deleteSection'; sectionIndex: number };

@Component({
  selector: 'app-journal-editor',
  standalone: true,
  imports: [FormsModule, JournalPastEditModalComponent],
  host: { class: 'flex h-full min-w-0 flex-1' },
  template: `
    <div class="glass-canvas flex h-full w-full min-w-0 flex-1 flex-col overflow-hidden rounded-t-2xl border-x border-t border-[var(--border-divider)] bg-[var(--bg-journal)]">
      <!-- Slim Obsidian-style top breadcrumb bar -->
      <header
        class="flex h-10 shrink-0 items-center justify-between gap-3 px-4"
      >
        <div class="flex min-w-0 items-center gap-2.5">
          @if (sidebarCollapsed()) {
            <button
              type="button"
              (click)="toggleSidebar.emit()"
              [title]="i18n.t().journal.toggleSidebar"
              class="cursor-pointer rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-3.5 w-3.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 6l6 6-6 6" />
              </svg>
            </button>
          }

          <div class="flex min-w-0 items-center gap-1.5 overflow-hidden font-mono text-[11px] text-[var(--text-muted)]">
            <span>journals</span>
            <span class="opacity-40">/</span>
            <span>{{ currentDate().slice(0, 4) }}</span>
            <span class="opacity-40">/</span>
            <span>{{ currentDate().slice(5, 7) }}</span>
            <span class="opacity-40">/</span>
            <span class="truncate font-semibold text-[var(--text-primary)]">{{ currentDate() }}</span>
          </div>

          @if (isPastLocked()) {
            <span
              data-testid="readonly-badge"
              class="shrink-0 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] text-amber-300"
            >
              {{ i18n.t().journal.readOnlyBadge }}
            </span>
          } @else if (isPastDate() && isPastUnlocked()) {
            <span
              class="shrink-0 rounded-full border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/25 px-2 py-0.5 font-mono text-[10px] text-[var(--accent-color)]"
            >
              {{ i18n.t().journal.unlockedPastBadge }}
            </span>
          }
        </div>

        <div class="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            data-testid="journal-add-section"
            (click)="requestAddSection()"
            class="cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium text-[var(--accent-color)] transition-colors hover:bg-[var(--bg-elevated)]"
          >
            {{ i18n.t().journal.addSection }}
          </button>

          <select
            class="cursor-pointer rounded-md bg-transparent px-2 py-1 text-[11px] text-[var(--text-muted)] outline-none transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            [ngModel]="''"
            (ngModelChange)="insertReference($event)"
          >
            <option value="" disabled class="bg-[var(--bg-elevated)]">
              {{
                referenceables().length > 0
                  ? i18n.t().journal.insertRefPlaceholder
                  : i18n.t().journal.noRefsAvailable
              }}
            </option>
            @for (entity of referenceables(); track entity.id) {
              <option
                [value]="entity.type + ':' + entity.id + '|' + entity.name"
                class="bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              >
                [{{ entity.type }}] {{ entity.name }}
              </option>
            }
          </select>

          <select
            class="cursor-pointer rounded-md bg-transparent px-2 py-1 text-[11px] text-[var(--text-muted)] outline-none transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
            [ngModel]="''"
            (ngModelChange)="onExportChoice($event)"
          >
            <option value="" disabled class="bg-[var(--bg-elevated)]">
              {{ i18n.t().journal.exportBtn }}
            </option>
            <option value="md" class="bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              {{ i18n.t().journal.exportMd }}
            </option>
            <option value="week" class="bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              {{ i18n.t().journal.exportZipWeek }}
            </option>
            <option value="month" class="bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              {{ i18n.t().journal.exportZipMonth }}
            </option>
            <option value="year" class="bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              {{ i18n.t().journal.exportZipYear }}
            </option>
            <option value="all" class="bg-[var(--bg-elevated)] text-[var(--text-primary)]">
              {{ i18n.t().journal.exportZipAll }}
            </option>
          </select>
        </div>
      </header>

      <!-- Full-height centered Live Preview canvas -->
      <div
        class="flex-1 overflow-y-auto px-8 py-8"
        (click)="onCanvasBackdropClick($event)"
      >
        <div class="mx-auto flex min-h-full max-w-[760px] flex-col">
          @if (wasRefactored()) {
            <div class="mb-4 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {{ i18n.t().journal.refactoredNotice }}
            </div>
          }

          @if (errorMessage()) {
            <div class="mb-4 rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-200">
              {{ errorMessage() }}
            </div>
          }

          @if (exportNotice()) {
            <div class="mb-4 rounded-md border border-[var(--accent-color)]/35 bg-[var(--surface-aux)]/20 px-3 py-1.5 font-mono text-[11px] text-[var(--accent-color)]">
              {{ exportNotice() }}
            </div>
          }

          @if (blocks().length === 0) {
            <div
              data-testid="empty-canvas-hint"
              class="cursor-text py-6 text-sm text-[var(--text-muted)]/70 transition-colors hover:text-[var(--text-muted)]"
              (click)="onEmptyCanvasClick($event)"
            >
              {{ i18n.t().journal.emptyDayHint }}
            </div>
          } @else {
            <div class="space-y-3" (click)="$event.stopPropagation()">
              @for (block of blocks(); track $index; let i = $index) {
                <div
                  class="group relative rounded-md transition-colors"
                  [class.hover:bg-white/[0.02]]="activeBlockIndex() !== i"
                >
                  @if (activeBlockIndex() === i) {
                    <textarea
                      #blockTextarea
                      data-testid="active-block-textarea"
                      [ngModel]="block.raw"
                      (ngModelChange)="onBlockChange(i, $event)"
                      (blur)="onBlockBlur()"
                      (keydown)="onBlockKeydown($event, i)"
                      (input)="autoResizeTextarea($event)"
                      rows="1"
                      spellcheck="false"
                      style="font-family: var(--journal-font)"
                      class="w-full resize-none overflow-hidden rounded-md bg-[var(--bg-elevated)]/80 px-2 py-1 text-[0.9rem] leading-[1.68] text-[var(--text-primary)] outline-none ring-1 ring-[var(--accent-color)]/35"
                    ></textarea>
                  } @else {
                    <div
                      data-testid="rendered-block"
                      class="jrn-preview cursor-text px-2 py-0.5"
                      [class.pt-5]="block.kind === 'divider' && i > 0"
                      (click)="requestEditBlock(i)"
                      [innerHTML]="renderBlockHtml(block.raw)"
                    ></div>

                    @if (block.kind === 'divider') {
                      <button
                        type="button"
                        (click)="requestDeleteSection($event, block.sectionIndex)"
                        [title]="i18n.t().journal.deleteSection"
                        class="absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer rounded px-1.5 py-0.5 font-mono text-xs text-[var(--text-muted)] opacity-0 transition-opacity hover:bg-red-500/15 hover:text-red-300 group-hover:opacity-100"
                        [class.top-[calc(50%+0.6rem)]]="i > 0"
                      >
                        ×
                      </button>
                    }
                  }
                </div>
              }
            </div>
          }

          <!-- Clickable breathing room below document like Obsidian -->
          <div class="min-h-[35vh] flex-1 cursor-text" (click)="onEmptyCanvasClick($event)"></div>
        </div>
      </div>

      <!-- Thin Obsidian-style bottom status bar -->
      <footer
        class="flex h-7 shrink-0 items-center justify-between border-t border-[var(--border-divider)] bg-[var(--bg-journal)] px-4 font-mono text-[11px] text-[var(--text-muted)]"
      >
        <div class="truncate">
          {{ vaultDisplayName() }}
        </div>

        <div class="flex shrink-0 items-center gap-3">
          <span>{{ sections().length }} {{ i18n.t().journal.sectionsCountLabel }}</span>
          <span class="opacity-40">·</span>
          <span>{{ wordCount() }} {{ i18n.t().journal.wordsCountLabel }}</span>
          <span class="opacity-40">·</span>
          <span>{{ charCount() }} {{ i18n.t().journal.charsCountLabel }}</span>
          <span class="opacity-40">·</span>
          <span
            [class.text-[var(--accent-color)]]="saveStatus() === 'saved' || saveStatus() === 'saving'"
            [class.text-amber-300]="saveStatus() === 'dirty'"
            [class.text-red-300]="saveStatus() === 'error'"
          >
            {{ statusLabel() }}
          </span>
        </div>
      </footer>

      @if (pendingPastAction()) {
        <app-journal-past-edit-modal
          [date]="currentDate()"
          (confirm)="confirmPastEdit()"
          (cancel)="pendingPastAction.set(null)"
        />
      }
    </div>
  `,
})
export class JournalEditorComponent implements OnInit, OnDestroy {
  private readonly journalGateway = inject(JOURNAL_GATEWAY);
  private readonly markdownPreview = inject(MarkdownPreviewService);
  private readonly sound = inject(SoundEffectsService);
  private readonly userConfigStore = inject(UserConfigStoreService);
  private readonly vaultStore = inject(VaultStoreService);
  readonly i18n = inject(I18nService);

  readonly date = input.required<string>();
  readonly todayDate = input.required<string>();
  readonly sidebarCollapsed = input<boolean>(false);
  readonly rightPanelCollapsed = input<boolean>(false);

  readonly datesChanged = output<void>();
  readonly toggleSidebar = output<void>();
  readonly toggleRightPanel = output<void>();

  @ViewChildren('blockTextarea') private blockTextareas?: QueryList<ElementRef<HTMLTextAreaElement>>;

  readonly currentDate = signal<string>('');
  readonly rawMarkdown = signal<string>('');
  readonly blocks = signal<JournalBlock[]>([]);
  readonly sections = signal<JournalSectionMeta[]>([]);
  readonly referenceables = signal<ReferenceableEntity[]>([]);
  readonly wasRefactored = signal(false);
  readonly saveStatus = signal<SaveStatus>('saved');
  readonly errorMessage = signal<string | null>(null);
  readonly exportNotice = signal<string | null>(null);

  readonly activeBlockIndex = signal<number | null>(null);
  readonly unlockedPastDates = signal<Set<string>>(new Set());
  readonly pendingPastAction = signal<PendingAction | null>(null);

  readonly isPastDate = computed(() => {
    const active = this.currentDate();
    return active.length > 0 && active < this.todayDate();
  });

  readonly isPastUnlocked = computed(() =>
    this.unlockedPastDates().has(this.currentDate()),
  );

  readonly isPastLocked = computed(
    () => this.isPastDate() && !this.isPastUnlocked(),
  );

  readonly wordCount = computed(() => {
    const text = this.rawMarkdown().replace(/\s+/g, ' ').trim();
    return text ? text.split(' ').length : 0;
  });

  readonly charCount = computed(() => this.rawMarkdown().length);

  readonly vaultDisplayName = computed(() => {
    const path = this.vaultStore.vaultPath();
    if (!path) return this.i18n.t().journal.vaultLabel;
    const parts = path.split(/[/\\]/).filter(Boolean);
    return parts[parts.length - 1] ?? path;
  });

  private readonly autosave$ = new Subject<string>();
  private autosaveSub?: Subscription;
  private isDirty = false;
  private saveGeneration = 0;
  private lastLoadedDate: string | null = null;
  private readonly encoder = new TextEncoder();

  constructor() {
    effect(() => {
      const requested = this.date();
      if (requested && requested !== this.lastLoadedDate) {
        this.lastLoadedDate = requested;
        void this.loadDate(requested, true);
      }
    });
  }

  async ngOnInit(): Promise<void> {
    this.autosaveSub = this.autosave$
      .pipe(debounceTime(5000), distinctUntilChanged())
      .subscribe((markdown) => {
        if (!this.isDirty) return;
        void this.persistMarkdown(this.currentDate(), markdown, this.saveGeneration);
      });

    await this.refreshReferenceables();
  }

  ngOnDestroy(): void {
    if (this.isDirty && this.currentDate()) {
      void this.persistMarkdown(this.currentDate(), this.rawMarkdown());
    }
    this.autosaveSub?.unsubscribe();
  }

  statusLabel(): string {
    const j = this.i18n.t().journal;
    const status = this.saveStatus();
    if (status === 'dirty') return j.statusDirty;
    if (status === 'saving') return j.statusSaving;
    if (status === 'error') return j.statusError;
    return j.statusSaved;
  }

  renderBlockHtml(raw: string): string {
    return this.markdownPreview.renderSafeHtml(raw);
  }

  async refreshReferenceables(): Promise<void> {
    this.referenceables.set(await this.journalGateway.listReferenceables());
  }

  async loadDate(targetDate: string, flushCurrent = true): Promise<void> {
    if (!targetDate) return;
    if (flushCurrent && this.isDirty && this.currentDate() && targetDate !== this.currentDate()) {
      await this.persistMarkdown(this.currentDate(), this.rawMarkdown());
    }

    this.lastLoadedDate = targetDate;
    this.saveGeneration += 1;
    this.activeBlockIndex.set(null);
    this.pendingPastAction.set(null);
    this.errorMessage.set(null);
    this.exportNotice.set(null);

    const result = await this.journalGateway.getDay(targetDate);
    this.currentDate.set(result.date);
    this.rawMarkdown.set(result.rawMarkdown);
    this.blocks.set(splitMarkdownIntoBlocks(result.rawMarkdown));
    this.sections.set(result.sections);
    this.wasRefactored.set(result.wasRefactored);
    this.saveStatus.set('saved');
    this.isDirty = false;
  }

  /**
   * Cancela cualquier autoguardado pendiente y limpia el lienzo cuando el dia
   * activo ha sido eliminado desde la barra lateral.
   */
  discardDate(deletedDate: string): void {
    if (this.currentDate() !== deletedDate) {
      return;
    }

    this.saveGeneration += 1;
    this.isDirty = false;
    this.activeBlockIndex.set(null);
    this.pendingPastAction.set(null);
    this.rawMarkdown.set('');
    this.blocks.set([]);
    this.sections.set([]);
    this.wasRefactored.set(false);
    this.saveStatus.set('saved');
    this.errorMessage.set(null);

    const nextUnlocked = new Set(this.unlockedPastDates());
    nextUnlocked.delete(deletedDate);
    this.unlockedPastDates.set(nextUnlocked);
  }

  requestEditBlock(index: number): void {
    if (this.isPastLocked()) {
      this.pendingPastAction.set({ type: 'editBlock', index });
      return;
    }
    this.activateBlock(index);
  }

  requestAddSection(): void {
    if (this.isPastLocked()) {
      this.pendingPastAction.set({ type: 'addSection' });
      return;
    }
    void this.addSectionNow();
  }

  requestDeleteSection(event: MouseEvent, sectionIndex: number): void {
    event.stopPropagation();
    if (this.isPastLocked()) {
      this.pendingPastAction.set({ type: 'deleteSection', sectionIndex });
      return;
    }
    void this.deleteSectionNow(sectionIndex);
  }

  onCanvasBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onEmptyCanvasClick(event);
    }
  }

  onEmptyCanvasClick(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isPastLocked()) {
      this.pendingPastAction.set({ type: 'appendBlock' });
      return;
    }
    this.appendAndEditBlock();
  }

  confirmPastEdit(): void {
    const action = this.pendingPastAction();
    if (!action) return;

    const nextUnlocked = new Set(this.unlockedPastDates());
    nextUnlocked.add(this.currentDate());
    this.unlockedPastDates.set(nextUnlocked);
    this.pendingPastAction.set(null);
    this.sound.play('journal.unlockPast');

    if (action.type === 'editBlock') {
      this.activateBlock(action.index);
    } else if (action.type === 'appendBlock') {
      this.appendAndEditBlock();
    } else if (action.type === 'addSection') {
      void this.addSectionNow();
    } else if (action.type === 'deleteSection') {
      void this.deleteSectionNow(action.sectionIndex);
    }
  }

  onBlockChange(index: number, nextRaw: string): void {
    const updatedBlocks = this.blocks().map((block, i) =>
      i === index ? { ...block, raw: nextRaw } : block,
    );
    this.blocks.set(updatedBlocks);
    this.queueMarkdownSave(joinBlocksToMarkdown(updatedBlocks));
  }

  onBlockBlur(): void {
    // Wait a tick so clicking another block or toolbar control does not flicker unnecessarily
    const cleaned = this.blocks().filter((block) => block.raw.trim().length > 0);
    if (cleaned.length !== this.blocks().length) {
      this.blocks.set(cleaned);
    }
    this.activeBlockIndex.set(null);
  }

  onBlockKeydown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.onBlockBlur();
      return;
    }

    if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key === 'Enter') {
      event.preventDefault();
      this.requestAddSection();
      return;
    }

    const textarea = event.target as HTMLTextAreaElement;
    if (event.key === 'ArrowUp' && textarea.selectionStart === 0 && index > 0) {
      event.preventDefault();
      this.activateBlock(index - 1);
      return;
    }

    if (
      event.key === 'ArrowDown' &&
      textarea.selectionEnd === textarea.value.length &&
      index < this.blocks().length - 1
    ) {
      event.preventDefault();
      this.activateBlock(index + 1);
    }
  }

  autoResizeTextarea(event: Event): void {
    const el = event.target as HTMLTextAreaElement;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }

  insertReference(encoded: string): void {
    if (!encoded) return;
    if (this.isPastLocked()) {
      this.pendingPastAction.set({ type: 'appendBlock' });
      return;
    }

    const token = `[[${encoded}]]`;
    const active = this.activeBlockIndex();
    if (active !== null && this.blocks()[active]) {
      const currentRaw = this.blocks()[active]?.raw ?? '';
      this.onBlockChange(active, `${currentRaw} ${token}`.trim());
      return;
    }

    this.appendAndEditBlock(token);
  }

  async onExportChoice(choice: string): Promise<void> {
    if (!choice) return;
    if (this.isDirty) {
      await this.persistMarkdown(this.currentDate(), this.rawMarkdown());
    }

    if (choice === 'md') {
      const result = await this.journalGateway.exportMd({ date: this.currentDate() });
      if (!result.canceled && result.outputPath) {
        this.exportNotice.set(`${this.i18n.t().journal.exportedNotice}: ${result.outputPath}`);
      }
      return;
    }

    const result = await this.journalGateway.exportZip({
      range: choice as JournalExportRange,
      referenceDate: this.currentDate(),
    });
    if (!result.canceled && result.outputPath) {
      this.sound.play('journal.export');
      this.exportNotice.set(
        `${this.i18n.t().journal.exportedNotice} (${result.exportedFiles}): ${result.outputPath}`,
      );
    }
  }

  private activateBlock(index: number): void {
    this.activeBlockIndex.set(index);
    setTimeout(() => {
      const textarea = this.blockTextareas?.first?.nativeElement;
      if (textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
        textarea.focus();
      }
    });
  }

  private appendAndEditBlock(initialText = ''): void {
    const currentBlocks = [...this.blocks()];
    if (currentBlocks.length === 0) {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const sep = this.userConfigStore.config()?.sectionSeparator ?? DEFAULT_SECTION_SEPARATOR;
      currentBlocks.push({
        raw: `${hhmm} ${sep}`,
        kind: 'divider',
        sectionIndex: 0,
      });
    }

    currentBlocks.push({
      raw: initialText,
      kind: 'content',
      sectionIndex: Math.max(0, currentBlocks[currentBlocks.length - 1]?.sectionIndex ?? 0),
    });

    this.blocks.set(currentBlocks);
    if (initialText) {
      this.queueMarkdownSave(joinBlocksToMarkdown(currentBlocks));
    }
    this.activateBlock(currentBlocks.length - 1);
  }

  private async addSectionNow(): Promise<void> {
    this.errorMessage.set(null);
    this.saveStatus.set('saving');
    const result = await this.journalGateway.addSection({
      date: this.currentDate(),
      rawMarkdown: this.rawMarkdown(),
      allowPastEdit: this.isPastDate() ? true : undefined,
    });

    this.rawMarkdown.set(result.rawMarkdown);
    const parsedBlocks = splitMarkdownIntoBlocks(result.rawMarkdown);
    parsedBlocks.push({
      raw: '',
      kind: 'content',
      sectionIndex: Math.max(0, result.sections.length - 1),
    });
    this.blocks.set(parsedBlocks);
    this.sections.set(result.sections);
    this.wasRefactored.set(result.wasRefactored);
    this.saveStatus.set('saved');
    this.isDirty = false;
    this.sound.play('journal.addSection');
    this.datesChanged.emit();
    this.activateBlock(parsedBlocks.length - 1);
  }

  private async deleteSectionNow(sectionIndex: number): Promise<void> {
    if (this.isDirty) {
      await this.persistMarkdown(this.currentDate(), this.rawMarkdown());
    }

    const result = await this.journalGateway.deleteSection({
      date: this.currentDate(),
      sectionIndex,
      allowPastEdit: this.isPastDate() ? true : undefined,
    });

    this.activeBlockIndex.set(null);
    this.rawMarkdown.set(result.rawMarkdown);
    this.blocks.set(splitMarkdownIntoBlocks(result.rawMarkdown));
    this.sections.set(result.sections);
    this.saveStatus.set('saved');
    this.isDirty = false;
    this.sound.play('entity.delete');
    this.datesChanged.emit();
  }

  private queueMarkdownSave(markdown: string): void {
    this.rawMarkdown.set(markdown);

    if (this.encoder.encode(markdown).byteLength > MAX_JOURNAL_BYTES) {
      this.saveStatus.set('error');
      this.errorMessage.set(this.i18n.t().journal.sizeLimitError);
      return;
    }

    this.errorMessage.set(null);
    this.isDirty = true;
    this.saveStatus.set('dirty');
    this.autosave$.next(markdown);
  }

  private async persistMarkdown(
    date: string,
    markdown: string,
    expectedGen?: number,
  ): Promise<void> {
    if (expectedGen !== undefined && expectedGen !== this.saveGeneration) {
      return;
    }
    this.saveStatus.set('saving');
    try {
      const result = await this.journalGateway.saveDay({
        date,
        rawMarkdown: markdown,
        allowPastEdit: this.isPastDate() ? true : undefined,
      });
      this.sections.set(result.sections);
      this.wasRefactored.set(result.wasRefactored);
      this.saveStatus.set('saved');
      this.isDirty = false;
      this.errorMessage.set(null);
      this.datesChanged.emit();
    } catch (err) {
      this.saveStatus.set('error');
      const message = err instanceof Error ? err.message : 'Save failed';
      this.errorMessage.set(
        message.includes('MAX_FILE_SIZE_EXCEEDED')
          ? this.i18n.t().journal.sizeLimitError
          : message,
      );
    }
  }
}
