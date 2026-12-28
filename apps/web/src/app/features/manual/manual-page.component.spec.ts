import { TestBed } from '@angular/core/testing';
import { createDefaultUserConfig } from '@cadenze/shared';
import { USER_CONFIG_GATEWAY } from '../../core/gateways/user-config.gateway';
import { VAULT_GATEWAY } from '../../core/gateways/vault.gateway';
import { I18nService } from '../../core/i18n/i18n.service';
import { KeyboardShortcutsService } from '../../core/services/keyboard-shortcuts.service';
import { ManualPageComponent } from './manual-page.component';

describe('ManualPageComponent', () => {
  beforeEach(async () => {
    const defaultCfg = createDefaultUserConfig({ username: 'Gabriel', language: 'es' });
    await TestBed.configureTestingModule({
      imports: [ManualPageComponent],
      providers: [
        {
          provide: VAULT_GATEWAY,
          useValue: {
            getStatus: async () => ({ hasVault: true, vaultPath: '/tmp/vault', isValid: true }),
            selectFolder: async () => null,
            create: async () => {
              throw new Error('unused');
            },
            open: async () => {
              throw new Error('unused');
            },
            relocate: async () => {
              throw new Error('unused');
            },
          },
        },
        {
          provide: USER_CONFIG_GATEWAY,
          useValue: {
            get: async () => defaultCfg,
            update: async () => defaultCfg,
          },
        },
      ],
    }).compileComponents();

    const shortcuts = TestBed.inject(KeyboardShortcutsService);
    shortcuts.leftSidebarOpen.set(true);
    const i18n = TestBed.inject(I18nService);
    i18n.setLanguage('es');
  });

  it('renders all 3 blocks in natural Spanish without removed jargon and switches to EN', () => {
    const fixture = TestBed.createComponent(ManualPageComponent);
    const i18n = TestBed.inject(I18nService);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.textContent).toContain('Cómo funciona CADENZE, paso a paso');
    expect(host.textContent).toContain('1. Sistema al completo');
    expect(host.textContent).toContain('2. Páginas y componentes');
    expect(host.textContent).toContain('3. Comandos y ajustes');

    // Removed English jargon should not leak into Spanish copy
    expect(host.textContent).not.toContain('Master-Detail');
    expect(host.textContent).not.toContain('WakeSlider');
    expect(host.textContent).not.toContain('Bucket Pattern');
    expect(host.textContent).not.toContain('DRAFT');

    i18n.setLanguage('en');
    fixture.detectChanges();

    expect(host.textContent).toContain('How CADENZE works, step by step');
    expect(host.textContent).toContain('1. Complete system');
    expect(host.textContent).toContain('2. Pages & components');
    expect(host.textContent).toContain('3. Commands & settings');
  });

  it('mounts real HabitCard, StateCard and GoalCard components with isolated demos', () => {
    const fixture = TestBed.createComponent(ManualPageComponent);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('app-habit-card').length).toBe(2);
    expect(host.querySelectorAll('app-state-card').length).toBe(1);
    expect(host.querySelectorAll('app-goal-card').length).toBe(4);

    // State omission (null) vs real 0
    const omitBtn = host.querySelector('[data-testid="manual-state-omit-btn"]') as HTMLButtonElement;
    const zeroBtn = host.querySelector('[data-testid="manual-state-zero-btn"]') as HTMLButtonElement;
    omitBtn.click();
    fixture.detectChanges();
    expect(component.demoStateValue()).toBeNull();

    zeroBtn.click();
    fixture.detectChanges();
    expect(component.demoStateValue()).toBe(0);

    // Goal milestone completion auto-transitions to COMPLETED at 100%
    component.onToggleDemoGoalMilestone({
      goalId: '00000000-0000-4000-8000-000000000101',
      milestoneId: '00000000-0000-4000-8000-000000000202',
      completed: true,
    });
    fixture.detectChanges();
    expect(component.demoGoalItems()[0].overallProgress).toBe(100);
    expect(component.demoGoalItems()[0].goal.status).toBe('COMPLETED');
  });

  it('toggles left index sidebar via KeyboardShortcutsService.toggleLeftSidebar()', () => {
    const fixture = TestBed.createComponent(ManualPageComponent);
    const shortcuts = TestBed.inject(KeyboardShortcutsService);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[data-testid="manual-sidebar"]')).not.toBeNull();

    shortcuts.toggleLeftSidebar();
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="manual-sidebar"]')).toBeNull();

    shortcuts.toggleLeftSidebar();
    fixture.detectChanges();
    expect(host.querySelector('[data-testid="manual-sidebar"]')).not.toBeNull();
  });

  it('filters sidebar sections by keyword search', () => {
    const fixture = TestBed.createComponent(ManualPageComponent);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const input = host.querySelector('[data-testid="manual-sidebar-search"]') as HTMLInputElement;
    input.value = 'tablero';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(host.querySelector('[data-testid="manual-nav-page-goals"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="manual-nav-system-vault"]')).toBeNull();
  });
});
