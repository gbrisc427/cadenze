import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { LayoutShellService } from './layout-shell.service';
import { SHORTCUT_REGISTRY } from './shortcut-registry';
import { VaultStoreService } from './vault-store.service';

@Injectable({ providedIn: 'root' })
export class KeyboardShortcutsService {
  private readonly router = inject(Router);
  private readonly vaultStore = inject(VaultStoreService);
  private readonly shell = inject(LayoutShellService);

  // Facade properties kept in sync with LayoutShellService for backward compatibility.
  readonly commandPaletteOpen = this.shell.commandPaletteOpen;
  readonly shortcutsModalOpen = this.shell.shortcutsModalOpen;
  readonly leftSidebarOpen = this.shell.leftSidebarOpen;
  readonly rightInspectorOpen = this.shell.rightInspectorOpen;
  readonly toggleLeftSidebarTick = this.shell.toggleLeftSidebarTick;
  readonly toggleRightInspectorTick = this.shell.toggleRightInspectorTick;
  readonly newJournalSectionTick = this.shell.newJournalSectionTick;

  readonly modKeyLabel =
    typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent)
      ? '⌘'
      : 'Ctrl';

  openCommandPalette(): void {
    this.shell.openCommandPalette();
  }

  closeCommandPalette(): void {
    this.shell.closeCommandPalette();
  }

  toggleCommandPalette(): void {
    this.shell.toggleCommandPalette();
  }

  toggleShortcutsModal(): void {
    this.shell.toggleShortcutsModal();
  }

  toggleLeftSidebar(): void {
    this.shell.toggleLeftSidebar();
  }

  toggleRightInspector(): void {
    this.shell.toggleRightInspector();
  }

  handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.shell.commandPaletteOpen()) {
        event.preventDefault();
        this.shell.closeCommandPalette();
        return;
      }
      if (this.shell.shortcutsModalOpen()) {
        event.preventDefault();
        this.shell.closeShortcutsModal();
        return;
      }
    }

    const mod = event.metaKey || event.ctrlKey;
    if (!mod) {
      return;
    }

    const key = event.key.toLowerCase();
    const match = SHORTCUT_REGISTRY.find((def) => {
      if (def.key !== key) return false;
      if (def.shift !== undefined && def.shift !== event.shiftKey) return false;
      return true;
    });

    if (!match) {
      return;
    }

    if (match.requiresVault && !this.vaultStore.hasVault()) {
      return;
    }

    event.preventDefault();
    if (match.route) {
      this.shell.closeCommandPalette();
      void this.router.navigate([match.route]);
      return;
    }

    switch (match.action) {
      case 'commandPalette':
        this.shell.toggleCommandPalette();
        break;
      case 'shortcutsModal':
        this.shell.toggleShortcutsModal();
        break;
      case 'toggleLeft':
        this.shell.toggleLeftSidebar();
        break;
      case 'toggleRight':
        this.shell.toggleRightInspector();
        break;
      case 'newSection':
        this.shell.triggerNewJournalSection();
        break;
    }
  }
}
