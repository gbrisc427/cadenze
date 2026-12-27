import { Injectable, signal } from '@angular/core';

/**
 * Estado reactivo global del layout del shell (sidebars, paleta de comandos y modal de atajos).
 * Separado de `KeyboardShortcutsService` para respetar SRP/ISP.
 */
@Injectable({ providedIn: 'root' })
export class LayoutShellService {
  readonly commandPaletteOpen = signal(false);
  readonly shortcutsModalOpen = signal(false);
  readonly leftSidebarOpen = signal(true);
  readonly rightInspectorOpen = signal(true);
  readonly toggleLeftSidebarTick = signal(0);
  readonly toggleRightInspectorTick = signal(0);
  readonly newJournalSectionTick = signal(0);

  openCommandPalette(): void {
    this.shortcutsModalOpen.set(false);
    this.commandPaletteOpen.set(true);
  }

  closeCommandPalette(): void {
    this.commandPaletteOpen.set(false);
  }

  toggleCommandPalette(): void {
    if (this.commandPaletteOpen()) {
      this.closeCommandPalette();
    } else {
      this.openCommandPalette();
    }
  }

  toggleShortcutsModal(): void {
    this.commandPaletteOpen.set(false);
    this.shortcutsModalOpen.update((v) => !v);
  }

  closeShortcutsModal(): void {
    this.shortcutsModalOpen.set(false);
  }

  toggleLeftSidebar(): void {
    this.leftSidebarOpen.update((v) => !v);
    this.toggleLeftSidebarTick.update((n) => n + 1);
  }

  toggleRightInspector(): void {
    this.rightInspectorOpen.update((v) => !v);
    this.toggleRightInspectorTick.update((n) => n + 1);
  }

  triggerNewJournalSection(): void {
    this.newJournalSectionTick.update((n) => n + 1);
  }
}
