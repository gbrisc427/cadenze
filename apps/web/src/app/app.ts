import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import type { Language } from '@cadenze/shared';
import { APP_GATEWAY } from './core/gateways/app.gateway';
import { I18nService } from './core/i18n/i18n.service';
import { KeyboardShortcutsService } from './core/services/keyboard-shortcuts.service';
import { SoundEffectsService } from './core/services/sound-effects.service';
import { ThemeAccentService } from './core/services/theme-accent.service';
import { UserConfigStoreService } from './core/services/user-config-store.service';
import { VaultStoreService } from './core/services/vault-store.service';
import { CommandPaletteComponent } from './core/layout/command-palette.component';
import { ProfilePopoverComponent } from './core/layout/profile-popover.component';
import { ShortcutsModalComponent } from './core/layout/shortcuts-modal.component';
import { LineIconComponent } from './shared/ui/line-icon.component';
import { UserAvatarComponent } from './shared/ui/user-avatar.component';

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
    UserAvatarComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly router = inject(Router);
  private readonly appGateway = inject(APP_GATEWAY);
  private readonly themeAccent = inject(ThemeAccentService);
  private readonly sound = inject(SoundEffectsService);
  readonly i18n = inject(I18nService);
  readonly vaultStore = inject(VaultStoreService);
  readonly userConfigStore = inject(UserConfigStoreService);
  readonly shortcuts = inject(KeyboardShortcutsService);

  readonly profilePopoverOpen = signal(false);
  readonly isDesktopBridge = signal(false);
  readonly currentUrl = signal(this.router.url);

  readonly isWelcomeRoute = computed(() => {
    const url = this.currentUrl().split('?')[0] ?? '';
    return url.startsWith('/welcome');
  });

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

  readonly vaultName = this.vaultStore.vaultName;

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        if (event.urlAfterRedirects !== this.currentUrl()) {
          this.sound.play('ui.navigate');
        }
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

  toggleProfilePopover(): void {
    const next = !this.profilePopoverOpen();
    this.profilePopoverOpen.set(next);
    if (next) {
      this.sound.play('ui.panelOpen');
    }
  }

  async toggleSoundEffects(): Promise<void> {
    const current = this.userConfigStore.config()?.soundEffectsEnabled ?? true;
    const next = !current;
    this.sound.setEnabled(next);
    if (next) {
      this.sound.preview();
    }
    if (this.vaultStore.hasVault()) {
      await this.userConfigStore.update({ soundEffectsEnabled: next });
    }
  }

  async switchLanguage(language: Language): Promise<void> {
    this.sound.play('ui.select');
    this.i18n.setLanguage(language);
    if (this.vaultStore.hasVault()) {
      await this.userConfigStore.update({ language });
    }
  }

  async switchAccent(accentColor: string): Promise<void> {
    this.sound.play('ui.select');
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
