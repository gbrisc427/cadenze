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
  journal: {
    title: string;
    today: string;
    journalsLabel: string;
    addSection: string;
    deleteSection: string;
    editorPlaceholder: string;
    emptyDayHint: string;
    refactoredNotice: string;
    readOnlyBadge: string;
    unlockedPastBadge: string;
    pastModalTitle: string;
    pastModalBody: string;
    pastModalConfirm: string;
    pastModalCancel: string;
    toggleSidebar: string;
    statusSaved: string;
    statusDirty: string;
    statusSaving: string;
    statusError: string;
    sizeLimitError: string;
    sectionsCountLabel: string;
    wordsCountLabel: string;
    charsCountLabel: string;
    insertRefPlaceholder: string;
    noRefsAvailable: string;
    exportBtn: string;
    exportMd: string;
    exportZipWeek: string;
    exportZipMonth: string;
    exportZipYear: string;
    exportZipAll: string;
    exportedNotice: string;
    searchPlaceholder: string;
    modeAll: string;
    modeHeading: string;
    modeTag: string;
    modeText: string;
    noResults: string;
    noPastEntries: string;
    vaultLabel: string;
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
      dashboard: 'Diario',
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
    journal: {
      title: 'Diario',
      today: 'Hoy',
      journalsLabel: 'Diarios',
      addSection: '+ Sección',
      deleteSection: 'Eliminar sección',
      editorPlaceholder: 'Escribe en Markdown...',
      emptyDayHint: 'Pulsa aquí o en "+ Sección" para empezar a escribir hoy...',
      refactoredNotice: 'Se suprimió texto externo por encima del primer separador.',
      readOnlyBadge: 'Solo lectura',
      unlockedPastBadge: 'Edición autorizada',
      pastModalTitle: 'Editar diario anterior',
      pastModalBody: 'Este diario pertenece a un día pasado y está protegido en modo solo lectura para preservar tu historial. ¿Deseas desbloquearlo para editarlo durante esta sesión?',
      pastModalConfirm: 'Permitir edición',
      pastModalCancel: 'Cancelar',
      toggleSidebar: 'Mostrar u ocultar diarios',
      statusSaved: 'Guardado',
      statusDirty: 'Pendiente',
      statusSaving: 'Guardando...',
      statusError: 'Error',
      sizeLimitError: 'El diario supera el límite máximo de 2 MB.',
      sectionsCountLabel: 'secciones',
      wordsCountLabel: 'palabras',
      charsCountLabel: 'caracteres',
      insertRefPlaceholder: 'Vincular',
      noRefsAvailable: 'Sin vínculos',
      exportBtn: 'Exportar',
      exportMd: 'Este día (.md)',
      exportZipWeek: 'Semana (.zip)',
      exportZipMonth: 'Mes (.zip)',
      exportZipYear: 'Año (.zip)',
      exportZipAll: 'Todo (.zip)',
      exportedNotice: 'Exportado',
      searchPlaceholder: 'Buscar diario...',
      modeAll: 'Todos',
      modeHeading: 'Título',
      modeTag: '#Tag',
      modeText: 'Texto',
      noResults: 'Sin coincidencias.',
      noPastEntries: 'Aún no hay entradas guardadas.',
      vaultLabel: 'Bóveda',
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
      dashboard: 'Journal',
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
    journal: {
      title: 'Journal',
      today: 'Today',
      journalsLabel: 'Journals',
      addSection: '+ Section',
      deleteSection: 'Delete section',
      editorPlaceholder: 'Write in Markdown...',
      emptyDayHint: 'Click here or "+ Section" to start writing today...',
      refactoredNotice: 'External text above the first separator was removed.',
      readOnlyBadge: 'Read-only',
      unlockedPastBadge: 'Unlocked',
      pastModalTitle: 'Edit past journal',
      pastModalBody: 'This journal belongs to a previous day and is locked in read-only mode to preserve your history. Do you want to unlock it for editing during this session?',
      pastModalConfirm: 'Allow editing',
      pastModalCancel: 'Cancel',
      toggleSidebar: 'Toggle journals sidebar',
      statusSaved: 'Saved',
      statusDirty: 'Pending',
      statusSaving: 'Saving...',
      statusError: 'Error',
      sizeLimitError: 'Journal exceeds the 2 MB maximum limit.',
      sectionsCountLabel: 'sections',
      wordsCountLabel: 'words',
      charsCountLabel: 'chars',
      insertRefPlaceholder: 'Link',
      noRefsAvailable: 'No links',
      exportBtn: 'Export',
      exportMd: 'This day (.md)',
      exportZipWeek: 'Week (.zip)',
      exportZipMonth: 'Month (.zip)',
      exportZipYear: 'Year (.zip)',
      exportZipAll: 'All (.zip)',
      exportedNotice: 'Exported',
      searchPlaceholder: 'Search journal...',
      modeAll: 'All',
      modeHeading: 'Heading',
      modeTag: '#Tag',
      modeText: 'Text',
      noResults: 'No matches found.',
      noPastEntries: 'No entries saved yet.',
      vaultLabel: 'Vault',
    },
    placeholders: {
      dashboardTitle: 'Daily Hub',
      dashboardDesc: 'Continuous journal editor, daily habits, states and active goals.',
      analyticsTitle: 'Analytics & Graph',
      analyticsDesc: 'Streaks, monthly heatmaps, state evolution and relationship graph.',
    },
  },
};
