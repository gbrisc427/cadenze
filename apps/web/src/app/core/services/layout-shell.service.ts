import { Injectable, inject, signal } from '@angular/core';
import { SoundEffectsService } from './sound-effects.service';

/**
 * Estado reactivo global del layout del shell (sidebars, paleta de comandos y modal de atajos).
 * Separado de `KeyboardShortcutsService` para respetar SRP/ISP.
 */
@Injectable({ providedIn: 'root' })
export class LayoutShellService {
  private readonly sound = inject(SoundEffectsService);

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
    this.sound.play('ui.panelOpen');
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
    const next = !this.shortcutsModalOpen();
    this.shortcutsModalOpen.set(next);
    if (next) {
      this.sound.play('ui.modalOpen');
    }
  }

  closeShortcutsModal(): void {
    this.shortcutsModalOpen.set(false);
  }

  toggleLeftSidebar(): void {
    this.leftSidebarOpen.update((v) => !v);
    this.toggleLeftSidebarTick.update((n) => n + 1);
    this.sound.play('ui.panelOpen');
  }

  toggleRightInspector(): void {
    this.rightInspectorOpen.update((v) => !v);
    this.toggleRightInspectorTick.update((n) => n + 1);
    this.sound.play('ui.panelOpen');
  }

  triggerNewJournalSection(): void {
    this.newJournalSectionTick.update((n) => n + 1);
  }
}
