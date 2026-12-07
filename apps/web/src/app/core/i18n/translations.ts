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
    missingVaultTitle: string;
    missingVaultHint: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    createVaultBtn: string;
    openVaultBtn: string;
    ipcStatusLabel: string;
    ipcConnected: string;
    ipcFallback: string;
    checkingIpc: string;
    vaultHint: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profileTitle: string;
    usernameLabel: string;
    saveProfileBtn: string;
    saving: string;
    saved: string;
    appearanceTitle: string;
    accentColorLabel: string;
    languageLabel: string;
    spanish: string;
    english: string;
    journalTitle: string;
    separatorLabel: string;
    customSeparatorLabel: string;
    separatorPreview: string;
    applySeparatorBtn: string;
    vaultTitle: string;
    activeVaultLabel: string;
    relocateBtn: string;
    relocateConfirmTitle: string;
    confirmBtn: string;
    cancelBtn: string;
  };
  placeholders: {
    dashboardTitle: string;
    dashboardDesc: string;
    analyticsTitle: string;
    analyticsDesc: string;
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
      missingVaultTitle: 'No se encontró la bóveda anterior',
      missingVaultHint: 'Selecciona otra carpeta o crea una nueva bóveda CADENZE.',
      usernameLabel: 'Tu nombre de usuario',
      usernamePlaceholder: 'Ej. Gabriel',
      createVaultBtn: 'Crear nueva bóveda',
      openVaultBtn: 'Abrir bóveda existente',
      ipcStatusLabel: 'Estado del proceso Electron / Node.js',
      ipcConnected: 'Conectado por IPC seguro',
      ipcFallback: 'Modo navegador (sin shell Electron)',
      checkingIpc: 'Verificando conexión IPC...',
      vaultHint: 'BETA v0.1 — Persistencia 100 % local en tu bóveda Markdown + JSON.',
    },
    settings: {
      title: 'Perfil y Preferencias',
      subtitle: 'Personaliza tu perfil, estética, idioma, separador de diario y ubicación de bóveda.',
      profileTitle: 'Perfil de Usuario',
      usernameLabel: 'Nombre de usuario',
      saveProfileBtn: 'Guardar nombre',
      saving: 'Guardando...',
      saved: 'Cambios guardados',
      appearanceTitle: 'Apariencia e Idioma',
      accentColorLabel: 'Color de acento',
      languageLabel: 'Idioma del sistema',
      spanish: 'Español',
      english: 'Inglés',
      journalTitle: 'Separador de Journaling',
      separatorLabel: 'Opciones predefinidas',
      customSeparatorLabel: 'Separador personalizado',
      separatorPreview: 'Vista previa en el diario',
      applySeparatorBtn: 'Aplicar separador',
      vaultTitle: 'Bóveda Local',
      activeVaultLabel: 'Carpeta activa',
      relocateBtn: 'Reubicar bóveda',
      relocateConfirmTitle: '¿Confirmas cambiar la bóveda activa a esta carpeta?',
      confirmBtn: 'Confirmar y recargar',
      cancelBtn: 'Cancelar',
    },
    placeholders: {
      dashboardTitle: 'Hub Diario',
      dashboardDesc: 'Editor continuo de journaling, hábitos del día, estados y metas activas.',
      analyticsTitle: 'Analítica y Grafo',
      analyticsDesc: 'Rachas, mapas de calor mensuales, evolución de estados y grafo de relaciones.',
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
      missingVaultTitle: 'Previous vault was not found',
      missingVaultHint: 'Select another folder or create a new CADENZE vault.',
      usernameLabel: 'Your username',
      usernamePlaceholder: 'e.g. Gabriel',
      createVaultBtn: 'Create new vault',
      openVaultBtn: 'Open existing vault',
      ipcStatusLabel: 'Electron / Node.js process status',
      ipcConnected: 'Connected via secure IPC',
      ipcFallback: 'Browser fallback mode (outside Electron shell)',
      checkingIpc: 'Checking IPC connection...',
      vaultHint: 'BETA v0.1 — 100% local persistence in your Markdown + JSON vault.',
    },
    settings: {
      title: 'Profile & Preferences',
      subtitle: 'Customize your profile, accent color, language, journal separator and vault location.',
      profileTitle: 'User Profile',
      usernameLabel: 'Username',
      saveProfileBtn: 'Save username',
      saving: 'Saving...',
      saved: 'Changes saved',
      appearanceTitle: 'Appearance & Language',
      accentColorLabel: 'Accent color',
      languageLabel: 'System language',
      spanish: 'Spanish',
      english: 'English',
      journalTitle: 'Journal Section Separator',
      separatorLabel: 'Preset separators',
      customSeparatorLabel: 'Custom separator',
      separatorPreview: 'Journal preview',
      applySeparatorBtn: 'Apply separator',
      vaultTitle: 'Local Vault',
      activeVaultLabel: 'Active folder',
      relocateBtn: 'Relocate vault',
      relocateConfirmTitle: 'Confirm switching active vault to this folder?',
      confirmBtn: 'Confirm & reload',
      cancelBtn: 'Cancel',
    },
    placeholders: {
      dashboardTitle: 'Daily Hub',
      dashboardDesc: 'Continuous journal editor, daily habits, states and active goals.',
      analyticsTitle: 'Analytics & Graph',
      analyticsDesc: 'Streaks, monthly heatmaps, state evolution and relationship graph.',
    },
  },
};
