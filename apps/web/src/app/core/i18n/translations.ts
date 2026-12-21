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
  habits: {
    title: string;
    newHabit: string;
    editHabit: string;
    empty: string;
    nameLabel: string;
    namePlaceholder: string;
    modalityLabel: string;
    booleanOption: string;
    discreteOption: string;
    recurrenceLabel: string;
    dailyOption: string;
    weeklyOption: string;
    monthlyOption: string;
    thresholdLabel: string;
    unitLabel: string;
    unitPlaceholder: string;
    save: string;
    cancel: string;
    deleteTitle: string;
    deleteBody: string;
    archiveAction: string;
    deleteForeverAction: string;
    archivedLabel: string;
    restoreAction: string;
    streakLabel: string;
    togglePanel: string;
    futureError: string;
  };
  states: {
    title: string;
    newState: string;
    editState: string;
    empty: string;
    nameLabel: string;
    namePlaceholder: string;
    minScaleLabel: string;
    maxScaleLabel: string;
    allowDecimalsLabel: string;
    decimalPlacesLabel: string;
    unitLabel: string;
    unitPlaceholder: string;
    omitAction: string;
    omittedBadge: string;
    avgLabel: string;
    save: string;
    cancel: string;
    deleteTitle: string;
    deleteBody: string;
    archiveAction: string;
    deleteForeverAction: string;
    archivedLabel: string;
    restoreAction: string;
    futureError: string;
    scaleError: string;
    rangeError: string;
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
    habits: {
      title: 'Hábitos',
      newHabit: 'Nuevo hábito',
      editHabit: 'Editar hábito',
      empty: 'No hay hábitos activos. Crea el primero con +.',
      nameLabel: 'Nombre',
      namePlaceholder: 'Ej. Lectura técnica',
      modalityLabel: 'Modalidad',
      booleanOption: 'Booleano (Sí/No)',
      discreteOption: 'Discreto (Cantidad)',
      recurrenceLabel: 'Recurrencia',
      dailyOption: 'Diaria',
      weeklyOption: 'Semanal',
      monthlyOption: 'Mensual',
      thresholdLabel: 'Umbral mínimo',
      unitLabel: 'Unidad (opcional)',
      unitPlaceholder: 'Ej. pág, vasos',
      save: 'Guardar',
      cancel: 'Cancelar',
      deleteTitle: '¿Archivar o borrar hábito?',
      deleteBody: 'Archivar lo oculta del panel diario conservando sus analíticas pasadas. Borrar elimina también todos sus registros mensuales.',
      archiveAction: 'Archivar',
      deleteForeverAction: 'Borrar definitivamente',
      archivedLabel: 'Archivados',
      restoreAction: 'Restaurar',
      streakLabel: 'racha',
      togglePanel: 'Mostrar u ocultar hábitos',
      futureError: 'No se pueden registrar hábitos en fechas futuras.',
    },
    states: {
      title: 'Estados',
      newState: 'Nuevo estado',
      editState: 'Editar estado',
      empty: 'No hay estados activos. Crea el primero con +.',
      nameLabel: 'Nombre',
      namePlaceholder: 'Ej. Energía, Estrés, Peso',
      minScaleLabel: 'Escala mín.',
      maxScaleLabel: 'Escala máx.',
      allowDecimalsLabel: 'Permitir decimales',
      decimalPlacesLabel: 'Cantidad de decimales',
      unitLabel: 'Unidad (opcional)',
      unitPlaceholder: 'Ej. /10, kg',
      omitAction: 'Omitir',
      omittedBadge: 'Omitido',
      avgLabel: 'Media',
      save: 'Guardar',
      cancel: 'Cancelar',
      deleteTitle: '¿Archivar o borrar estado?',
      deleteBody: 'Archivar lo oculta del panel diario conservando sus históricos. Borrar elimina también todos sus registros mensuales.',
      archiveAction: 'Archivar',
      deleteForeverAction: 'Borrar definitivamente',
      archivedLabel: 'Archivados',
      restoreAction: 'Restaurar',
      futureError: 'No se pueden registrar estados en fechas futuras.',
      scaleError: 'La escala mínima debe ser menor que la máxima.',
      rangeError: 'El valor debe estar dentro de la escala configurada.',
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
    habits: {
      title: 'Habits',
      newHabit: 'New habit',
      editHabit: 'Edit habit',
      empty: 'No active habits yet. Create your first one with +.',
      nameLabel: 'Name',
      namePlaceholder: 'e.g. Technical reading',
      modalityLabel: 'Modality',
      booleanOption: 'Boolean (Done/Not done)',
      discreteOption: 'Discrete (Count)',
      recurrenceLabel: 'Recurrence',
      dailyOption: 'Daily',
      weeklyOption: 'Weekly',
      monthlyOption: 'Monthly',
      thresholdLabel: 'Minimum threshold',
      unitLabel: 'Unit (optional)',
      unitPlaceholder: 'e.g. pages, cups',
      save: 'Save',
      cancel: 'Cancel',
      deleteTitle: 'Archive or delete habit?',
      deleteBody: 'Archiving hides it from the daily panel while preserving historical analytics. Deleting permanently removes all monthly logs.',
      archiveAction: 'Archive',
      deleteForeverAction: 'Delete permanently',
      archivedLabel: 'Archived',
      restoreAction: 'Restore',
      streakLabel: 'streak',
      togglePanel: 'Toggle habits panel',
      futureError: 'Cannot log habits on future dates.',
    },
    states: {
      title: 'States',
      newState: 'New state',
      editState: 'Edit state',
      empty: 'No active states yet. Create your first one with +.',
      nameLabel: 'Name',
      namePlaceholder: 'e.g. Energy, Stress, Weight',
      minScaleLabel: 'Min scale',
      maxScaleLabel: 'Max scale',
      allowDecimalsLabel: 'Allow decimals',
      decimalPlacesLabel: 'Decimal places',
      unitLabel: 'Unit (optional)',
      unitPlaceholder: 'e.g. /10, kg',
      omitAction: 'Omit',
      omittedBadge: 'Omitted',
      avgLabel: 'Avg',
      save: 'Save',
      cancel: 'Cancel',
      deleteTitle: 'Archive or delete state?',
      deleteBody: 'Archiving hides it from the daily panel while preserving historical data. Deleting permanently removes all monthly logs.',
      archiveAction: 'Archive',
      deleteForeverAction: 'Delete permanently',
      archivedLabel: 'Archived',
      restoreAction: 'Restore',
      futureError: 'Cannot log states on future dates.',
      scaleError: 'Minimum scale must be less than maximum scale.',
      rangeError: 'Value must be inside the configured scale.',
    },
    placeholders: {
      dashboardTitle: 'Daily Hub',
      dashboardDesc: 'Continuous journal editor, daily habits, states and active goals.',
      analyticsTitle: 'Analytics & Graph',
      analyticsDesc: 'Streaks, monthly heatmaps, state evolution and relationship graph.',
    },
  },
};
