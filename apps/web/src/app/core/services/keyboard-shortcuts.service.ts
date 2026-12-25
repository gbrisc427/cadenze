import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { VaultStoreService } from './vault-store.service';

@Injectable({ providedIn: 'root' })
export class KeyboardShortcutsService {
  private readonly router = inject(Router);
  private readonly vaultStore = inject(VaultStoreService);

  readonly commandPaletteOpen = signal(false);
  readonly shortcutsModalOpen = signal(false);
  readonly leftSidebarOpen = signal(true);
  readonly rightInspectorOpen = signal(true);
  readonly toggleLeftSidebarTick = signal(0);
  readonly toggleRightInspectorTick = signal(0);
  readonly newJournalSectionTick = signal(0);

  readonly modKeyLabel =
    typeof navigator !== 'undefined' && /mac/i.test(navigator.platform || navigator.userAgent)
      ? '⌘'
      : 'Ctrl';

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

  toggleLeftSidebar(): void {
    this.leftSidebarOpen.update((v) => !v);
    this.toggleLeftSidebarTick.update((n) => n + 1);
  }

  toggleRightInspector(): void {
    this.rightInspectorOpen.update((v) => !v);
    this.toggleRightInspectorTick.update((n) => n + 1);
  }

  handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      if (this.commandPaletteOpen()) {
        event.preventDefault();
        this.commandPaletteOpen.set(false);
        return;
      }
      if (this.shortcutsModalOpen()) {
        event.preventDefault();
        this.shortcutsModalOpen.set(false);
        return;
      }
    }

    const mod = event.metaKey || event.ctrlKey;
    if (!mod) {
      return;
    }

    const key = event.key.toLowerCase();

    if (key === 'k') {
      event.preventDefault();
      this.toggleCommandPalette();
      return;
    }

    if (key === '/') {
      event.preventDefault();
      this.toggleShortcutsModal();
      return;
    }

    if (!this.vaultStore.hasVault()) {
      return;
    }

    if (key === '1') {
      event.preventDefault();
      this.commandPaletteOpen.set(false);
      void this.router.navigate(['/dashboard']);
      return;
    }

    if (key === '2') {
      event.preventDefault();
      this.commandPaletteOpen.set(false);
      void this.router.navigate(['/habits']);
      return;
    }

    if (key === '3') {
      event.preventDefault();
      this.commandPaletteOpen.set(false);
      void this.router.navigate(['/states']);
      return;
    }

    if (key === '4') {
      event.preventDefault();
      this.commandPaletteOpen.set(false);
      void this.router.navigate(['/goals']);
      return;
    }

    if (key === '5') {
      event.preventDefault();
      this.commandPaletteOpen.set(false);
      void this.router.navigate(['/analytics']);
      return;
    }

    if (key === '6') {
      event.preventDefault();
      this.commandPaletteOpen.set(false);
      void this.router.navigate(['/manual']);
      return;
    }

    if (key === ',') {
      event.preventDefault();
      this.commandPaletteOpen.set(false);
      void this.router.navigate(['/settings']);
      return;
    }

    if (key === 'b' && !event.shiftKey) {
      event.preventDefault();
      this.toggleLeftSidebar();
      return;
    }

    if (key === 'i' && !event.shiftKey) {
      event.preventDefault();
      this.toggleRightInspector();
      return;
    }

    if (key === 'n' && event.shiftKey) {
      event.preventDefault();
      this.newJournalSectionTick.update((n) => n + 1);
    }
  }
}
