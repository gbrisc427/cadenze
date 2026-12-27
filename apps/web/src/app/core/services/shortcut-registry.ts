export type ShortcutGroup = 'navigation' | 'panels' | 'general';

export interface ShortcutDefinition {
  id: string;
  key: string;
  shift?: boolean;
  requiresVault: boolean;
  group: ShortcutGroup;
  route?: string;
  action?: 'commandPalette' | 'shortcutsModal' | 'toggleLeft' | 'toggleRight' | 'newSection';
  keysDisplay: readonly string[];
}

/**
 * Registro declarativo único de atajos de teclado globales (OCP / DRY).
 */
export const SHORTCUT_REGISTRY: ReadonlyArray<ShortcutDefinition> = [
  { id: 'palette', key: 'k', requiresVault: false, group: 'general', action: 'commandPalette', keysDisplay: ['MOD', 'K'] },
  { id: 'shortcuts', key: '/', requiresVault: false, group: 'general', action: 'shortcutsModal', keysDisplay: ['MOD', '/'] },
  { id: 'nav-dashboard', key: '1', requiresVault: true, group: 'navigation', route: '/dashboard', keysDisplay: ['MOD', '1'] },
  { id: 'nav-habits', key: '2', requiresVault: true, group: 'navigation', route: '/habits', keysDisplay: ['MOD', '2'] },
  { id: 'nav-states', key: '3', requiresVault: true, group: 'navigation', route: '/states', keysDisplay: ['MOD', '3'] },
  { id: 'nav-goals', key: '4', requiresVault: true, group: 'navigation', route: '/goals', keysDisplay: ['MOD', '4'] },
  { id: 'nav-analytics', key: '5', requiresVault: true, group: 'navigation', route: '/analytics', keysDisplay: ['MOD', '5'] },
  { id: 'nav-manual', key: '6', requiresVault: true, group: 'navigation', route: '/manual', keysDisplay: ['MOD', '6'] },
  { id: 'nav-settings', key: ',', requiresVault: true, group: 'navigation', route: '/settings', keysDisplay: ['MOD', ','] },
  { id: 'toggle-left', key: 'b', shift: false, requiresVault: true, group: 'panels', action: 'toggleLeft', keysDisplay: ['MOD', 'B'] },
  { id: 'toggle-right', key: 'i', shift: false, requiresVault: true, group: 'panels', action: 'toggleRight', keysDisplay: ['MOD', 'I'] },
  { id: 'new-section', key: 'n', shift: true, requiresVault: true, group: 'panels', action: 'newSection', keysDisplay: ['MOD', 'Shift', 'N'] },
];

export function resolveShortcutKeysDisplay(def: ShortcutDefinition, modKeyLabel: string): string[] {
  return def.keysDisplay.map((token) => (token === 'MOD' ? modKeyLabel : token));
}
