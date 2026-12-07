import type { Language } from '@cadenze/shared';

export interface TranslationDictionary {
  nav: {
    welcome: string;
    dashboard: string;
    analytics: string;
    settings: string;
  };
  welcome: {
    subtitle: string;
    ipcStatusLabel: string;
    ipcConnected: string;
    ipcFallback: string;
    checkingIpc: string;
    vaultHint: string;
  };
  placeholders: {
    dashboardTitle: string;
    dashboardDesc: string;
    analyticsTitle: string;
    analyticsDesc: string;
    settingsTitle: string;
    settingsDesc: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  es: {
    nav: {
      welcome: 'Inicio',
      dashboard: 'Panel Diario',
      analytics: 'Analítica',
      settings: 'Ajustes',
    },
    welcome: {
      subtitle: 'Motor local de telemetría personal, journaling continuo y metas.',
      ipcStatusLabel: 'Estado del proceso Electron / Node.js',
      ipcConnected: 'Conectado por IPC seguro',
      ipcFallback: 'Modo navegador (sin shell Electron)',
      checkingIpc: 'Verificando conexión IPC...',
      vaultHint: 'BETA v0.1 — Persistencia 100 % local en tu bóveda Markdown + JSON.',
    },
    placeholders: {
      dashboardTitle: 'Hub Diario',
      dashboardDesc: 'Editor continuo de journaling, hábitos del día, estados y metas activas.',
      analyticsTitle: 'Analítica y Grafo',
      analyticsDesc: 'Rachas, mapas de calor mensuales, evolución de estados y grafo de relaciones.',
      settingsTitle: 'Perfil y Preferencias',
      settingsDesc: 'Nombre de usuario, idioma (ES/EN), color de acento, separador y ubicación de bóveda.',
    },
  },
  en: {
    nav: {
      welcome: 'Welcome',
      dashboard: 'Dashboard',
      analytics: 'Analytics',
      settings: 'Settings',
    },
    welcome: {
      subtitle: 'Local personal telemetry engine, continuous journaling and goals.',
      ipcStatusLabel: 'Electron / Node.js process status',
      ipcConnected: 'Connected via secure IPC',
      ipcFallback: 'Browser fallback mode (outside Electron shell)',
      checkingIpc: 'Checking IPC connection...',
      vaultHint: 'BETA v0.1 — 100% local persistence in your Markdown + JSON vault.',
    },
    placeholders: {
      dashboardTitle: 'Daily Hub',
      dashboardDesc: 'Continuous journal editor, daily habits, states and active goals.',
      analyticsTitle: 'Analytics & Graph',
      analyticsDesc: 'Streaks, monthly heatmaps, state evolution and relationship graph.',
      settingsTitle: 'Profile & Preferences',
      settingsDesc: 'Username, language (ES/EN), accent color, separator and vault location.',
    },
  },
};
