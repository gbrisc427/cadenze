import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import type { Language } from '@cadenze/shared';
import { APP_GATEWAY } from './core/gateways/app.gateway';
import { I18nService } from './core/i18n/i18n.service';
import { KeyboardShortcutsService } from './core/services/keyboard-shortcuts.service';
import { ThemeAccentService } from './core/services/theme-accent.service';
import { UserConfigStoreService } from './core/services/user-config-store.service';
import { VaultStoreService } from './core/services/vault-store.service';
import { CommandPaletteComponent } from './shared/ui/command-palette.component';
import { LineIconComponent } from './shared/ui/line-icon.component';
import { ProfilePopoverComponent } from './shared/ui/profile-popover.component';
import { ShortcutsModalComponent } from './shared/ui/shortcuts-modal.component';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LineIconComponent,
    ProfilePopoverComponent,
    CommandPaletteComponent,
    ShortcutsModalComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly router = inject(Router);
  private readonly appGateway = inject(APP_GATEWAY);
  private readonly themeAccent = inject(ThemeAccentService);
  readonly i18n = inject(I18nService);
  readonly vaultStore = inject(VaultStoreService);
  readonly userConfigStore = inject(UserConfigStoreService);
  readonly shortcuts = inject(KeyboardShortcutsService);

  readonly profilePopoverOpen = signal(false);
  readonly isDesktopBridge = signal(false);
  readonly currentUrl = signal(this.router.url);

  readonly isDashboardRoute = computed(() => {
    const url = this.currentUrl().split('?')[0] ?? '';
    return url === '' || url === '/' || url.startsWith('/dashboard');
  });

  readonly isManualRoute = computed(() => {
    const url = this.currentUrl().split('?')[0] ?? '';
    return url.startsWith('/manual');
  });

  readonly isAnalyticsRoute = computed(() => {
    const url = this.currentUrl().split('?')[0] ?? '';
    return url.startsWith('/analytics');
  });

  readonly hasLeftSidebarRoute = computed(() => this.isDashboardRoute() || this.isManualRoute());
  readonly hasRightPanelRoute = computed(() => this.isDashboardRoute() || this.isAnalyticsRoute());

  readonly vaultName = computed(() => {
    const raw = this.vaultStore.vaultPath();
    if (!raw) return '';
    const parts = raw.split(/[\\/]/).filter(Boolean);
    return parts[parts.length - 1] ?? raw;
  });

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
      });
  }

  async ngOnInit(): Promise<void> {
    this.currentUrl.set(this.router.url);
    try {
      const info = await this.appGateway.ping();
      this.isDesktopBridge.set(info.platform !== 'browser');
      this.themeAccent.setPlatform(info.platform);
    } catch {
      this.isDesktopBridge.set(false);
      this.themeAccent.setPlatform('browser');
    }
  }

  @HostListener('window:keydown', ['$event'])
  onWindowKeydown(event: KeyboardEvent): void {
    this.shortcuts.handleKeydown(event);
  }

  async switchLanguage(language: Language): Promise<void> {
    this.i18n.setLanguage(language);
    if (this.vaultStore.hasVault()) {
      await this.userConfigStore.update({ language });
    }
  }

  async switchAccent(accentColor: string): Promise<void> {
    if (this.vaultStore.hasVault()) {
      await this.userConfigStore.update({ accentColor });
    }
  }

  openSettingsFromPopover(): void {
    this.profilePopoverOpen.set(false);
    void this.router.navigate(['/settings']);
  }

  openShortcutsFromPopover(): void {
    this.profilePopoverOpen.set(false);
    this.shortcuts.toggleShortcutsModal();
  }

  openManualFromPopover(): void {
    this.profilePopoverOpen.set(false);
    void this.router.navigate(['/manual']);
  }
}
