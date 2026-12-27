import type { Language } from '@cadenze/shared';

export interface TranslationDictionary {
  nav: {
    welcome: string;
    dashboard: string;
    analytics: string;
    manual: string;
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
    surfaceStyleLabel: string;
    surfaceStyleGlass: string;
    surfaceStyleSolid: string;
    surfaceStyleHint: string;
    soundLabel: string;
    soundHint: string;
    soundVolumeLabel: string;
    soundPreviewBtn: string;
    soundOn: string;
    soundOff: string;
    glassIntensityLabel: string;
    glassPresetSolid: string;
    glassPresetBalanced: string;
    glassPresetMax: string;
    accentColorLabel: string;
    languageLabel: string;
    spanish: string;
    english: string;
    journalTitle: string;
    journalFontLabel: string;
    journalFontPrimary: string;
    journalFontSecondary: string;
    journalFontSample: string;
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
    shortcutsCardTitle: string;
    shortcutsCardHint: string;
    openShortcutsBtn: string;
  };
  journal: {
    title: string;
    today: string;
    journalsLabel: string;
    addSection: string;
    deleteSection: string;
    deleteDayHold: string;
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
    thresholdDailyLabel: string;
    thresholdWeeklyLabel: string;
    thresholdMonthlyLabel: string;
    periodThisWeek: string;
    periodThisMonth: string;
    periodWeekShort: string;
    periodMonthShort: string;
    doneThisWeek: string;
    doneThisMonth: string;
    streakUnitDay: string;
    streakUnitWeek: string;
    streakUnitMonth: string;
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
    filterAll: string;
    completedToday: string;
    bestStreak: string;
    activeCount: string;
    consistency: string;
    todayLabel: string;
    weeklyMatrix: string;
    filterBoolean: string;
    filterDiscrete: string;
    activeHabitsWord: string;
    activeWord: string;
    collectiveStreakLabel: string;
    collectiveFulfilled: string;
    filteringByDate: string;
    backToToday: string;
    heatmapRangeLabel: string;
    rangeWeek: string;
    rangeMonth: string;
    rangeYear: string;
    rangeCustom: string;
    complianceLabel: string;
    avgShort: string;
    minShort: string;
    maxShort: string;
    sortCoverageDesc: string;
    sortCoverageAsc: string;
    sortCustom: string;
    dragToReorder: string;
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
    recordedToday: string;
    activeCount: string;
    selectStateHint: string;
    todayValue: string;
    linkedGoals: string;
    activeStatesWord: string;
    activeWord: string;
    chartRangeLabel: string;
    rangeWeek: string;
    rangeMonth: string;
    rangeYear: string;
    rangeCustom: string;
    minLabel: string;
    maxLabel: string;
    sortAvgDesc: string;
    sortAvgAsc: string;
  };
  goals: {
    title: string;
    newGoal: string;
    editGoal: string;
    empty: string;
    filterAll: string;
    statusDraft: string;
    statusActive: string;
    statusCompleted: string;
    statusAbandoned: string;
    typeMilestones: string;
    typeHabit: string;
    typeState: string;
    titleLabel: string;
    titlePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    startDateLabel: string;
    deadlineLabel: string;
    recurrenceLabel: string;
    recurrenceNone: string;
    recurrenceWeekly: string;
    recurrenceMonthly: string;
    autoResetWeeklyHint: string;
    autoResetMonthlyHint: string;
    periodWeekBadge: string;
    periodMonthBadge: string;
    computationLabel: string;
    milestonesLabel: string;
    addMilestone: string;
    milestonePlaceholder: string;
    linkedHabitLabel: string;
    linkedStateLabel: string;
    targetValueLabel: string;
    directionLabel: string;
    directionAtLeast: string;
    directionAtMost: string;
    noHabitsAvailable: string;
    noStatesAvailable: string;
    activateAction: string;
    completeAction: string;
    abandonAction: string;
    reopenAction: string;
    toDraftAction: string;
    deleteConfirm: string;
    milestonesShort: string;
    noDataYet: string;
    deadlineLabelShort: string;
    save: string;
    cancel: string;
    requiredDeadlineError: string;
    invalidDatesError: string;
    invalidTargetError: string;
    selectEntityError: string;
    dueToday: string;
    overdueDays: string;
    daysLeft: string;
    boardView: string;
    listView: string;
    allTypes: string;
    nearestDeadline: string;
    avgProgress: string;
    moreActions: string;
    activeGoalsWord: string;
    activeWord: string;
    sortProgressDesc: string;
    sortProgressAsc: string;
    sortDeadlineAsc: string;
    sortCustom: string;
  };
  analytics: {
    title: string;
    tabHabits: string;
    tabStates: string;
    tabGraph: string;
    tabGraphShort: string;
    refresh: string;
    range1d: string;
    range7d: string;
    range30d: string;
    range90d: string;
    range180d: string;
    range365d: string;
    rangeAll: string;
    rangeCustom: string;
    addWidget: string;
    editWidget: string;
    deleteWidget: string;
    widgetTitleLabel: string;
    widgetDescLabel: string;
    widgetChartLabel: string;
    widgetRangeLabel: string;
    widgetSizeLabel: string;
    chartRings: string;
    chartBar: string;
    chartArea: string;
    chartHeatmap: string;
    chartStacked: string;
    chartKpi: string;
    chartTodo: string;
    chartGoalCard: string;
    chartHabitCard: string;
    chartStateCard: string;
    chartGroupSummary: string;
    chartGroupActions: string;
    kpiSourceLabel: string;
    kpiMetricLabel: string;
    kpiSourceGlobal: string;
    kpiCompletedDays: string;
    kpiCurrentStreak: string;
    kpiMaxStreak: string;
    kpiConsistencyRate: string;
    kpiTotalVolume: string;
    kpiStateAverage: string;
    kpiStateMin: string;
    kpiStateMax: string;
    kpiStateCoverage: string;
    kpiGoalProgress: string;
    kpiGoalDaysLeft: string;
    kpiGoalsAvgProgress: string;
    groupPulseDone: string;
    groupRoutineToday: string;
    todoPlaceholder: string;
    todoEmpty: string;
    todoUndoHint: string;
    todoPendingCount: string;
    groupMembersLabel: string;
    groupSelectedCount: string;
    groupEmpty: string;
    groupSelectGoal: string;
    allowedSizesLabel: string;
    moreItems: string;
    goalNextMilestone: string;
    stateOmitShort: string;
    groupTypeReadOnly: string;
    groupTypeInteractive: string;
    toggleGallery: string;
    galleryTitle: string;
    galleryHint: string;
    galleryFilterAll: string;
    galleryFilterInteractive: string;
    galleryFilterReadOnly: string;
    flipToView: string;
    currentStreak: string;
    maxStreak: string;
    consistency30d: string;
    totalCompleted: string;
    heatmapMonthly: string;
    heatmapAnnual: string;
    daysLabel: string;
    noHabits: string;
    noStates: string;
    noStatePoints: string;
    avgLabel: string;
    minLabel: string;
    maxLabel: string;
    recordedDays: string;
    linkedGoalsTitle: string;
    omittedNote: string;
    graphEmpty: string;
    graphFilters: string;
    hideIsolated: string;
    resetLayout: string;
    selectedNode: string;
    connections: string;
    nodeHabit: string;
    nodeState: string;
    nodeGoal: string;
    nodeJournal: string;
    nodeTag: string;
    edgeGoalLink: string;
    edgeReference: string;
    edgeTag: string;
  };
  ui: {
    cmdPlaceholder: string;
    cmdEmpty: string;
    cmdGroupNav: string;
    cmdGroupActions: string;
    cmdGroupJournal: string;
    cmdNewSection: string;
    cmdToggleLeft: string;
    cmdToggleRight: string;
    cmdToggleLang: string;
    cmdShortcuts: string;
    profileVault: string;
    profileAccent: string;
    profileLanguage: string;
    profileOpenSettings: string;
    profileShortcuts: string;
    profileManual: string;
    profileManualSoon: string;
    profileConnected: string;
    profileOffline: string;
    profileSoundOn: string;
    profileSoundOff: string;
    dailyPulse: string;
    pulseHabits: string;
    pulseStates: string;
    pulseGoals: string;
    tabOverview: string;
    overviewGoalsDist: string;
    overviewUpcoming: string;
    overviewBestStreak: string;
    overviewActiveGoals: string;
    overviewNoGoals: string;
    overviewActivity14d: string;
    overviewViewAll: string;
    graphZoomIn: string;
    graphZoomOut: string;
    shortcutsTitle: string;
    shortcutsSubtitle: string;
    shortcutsGroupNav: string;
    shortcutsGroupJournal: string;
    shortcutsGroupSystem: string;
    shortcutPalette: string;
    shortcutPaletteDesc: string;
    shortcutNavDashboard: string;
    shortcutNavDashboardDesc: string;
    shortcutNavHabits: string;
    shortcutNavHabitsDesc: string;
    shortcutNavStates: string;
    shortcutNavStatesDesc: string;
    shortcutNavGoals: string;
    shortcutNavGoalsDesc: string;
    shortcutNavAnalytics: string;
    shortcutNavAnalyticsDesc: string;
    shortcutNavManual: string;
    shortcutNavManualDesc: string;
    shortcutNavSettings: string;
    shortcutNavSettingsDesc: string;
    shortcutToggleLeft: string;
    shortcutToggleLeftDesc: string;
    shortcutToggleRight: string;
    shortcutToggleRightDesc: string;
    shortcutNewSection: string;
    shortcutNewSectionDesc: string;
    shortcutHelp: string;
    shortcutHelpDesc: string;
    shortcutEscape: string;
    shortcutEscapeDesc: string;
    toggleManualIndex: string;
    filterSortLabel: string;
    filterStatusLabel: string;
    filterRangeLabel: string;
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
      manual: 'Manual',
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
      surfaceStyleLabel: 'Estilo de superficie',
      surfaceStyleGlass: 'Liquid Glass',
      surfaceStyleSolid: 'Sólido',
      surfaceStyleHint:
        'Vidrio esmerilado minimalista con translucidez nativa. Respeta la accesibilidad del sistema.',
      soundLabel: 'Sonidos de interfaz',
      soundHint: 'Micro-sonidos sintetizados localmente para acciones, logros y navegación.',
      soundVolumeLabel: 'Volumen',
      soundPreviewBtn: 'Probar',
      soundOn: 'Activos',
      soundOff: 'Silenciados',
      glassIntensityLabel: 'Liquid Glass',
      glassPresetSolid: 'Sólido',
      glassPresetBalanced: 'Equilibrado',
      glassPresetMax: 'Máximo',
      accentColorLabel: 'Color de acento',
      languageLabel: 'Idioma del sistema',
      spanish: 'Español',
      english: 'Inglés',
      journalTitle: 'Diario y Tipografía',
      journalFontLabel: 'Tipografía del diario',
      journalFontPrimary: 'Sora (Primaria)',
      journalFontSecondary: 'Source Code Pro (Secundaria)',
      journalFontSample: 'Reflexión del día — foco sostenido y claridad mental.',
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
      shortcutsCardTitle: 'Atajos de teclado',
      shortcutsCardHint: 'Consulta todos los comandos disponibles por módulo.',
      openShortcutsBtn: 'Ver todos los atajos',
    },
    journal: {
      title: 'Diario',
      today: 'Hoy',
      journalsLabel: 'Diarios',
      addSection: '+ Sección',
      deleteSection: 'Eliminar sección',
      deleteDayHold: 'Mantén pulsado para borrar este día',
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
      thresholdDailyLabel: 'Objetivo diario',
      thresholdWeeklyLabel: 'Objetivo semanal',
      thresholdMonthlyLabel: 'Objetivo mensual',
      periodThisWeek: 'esta semana',
      periodThisMonth: 'este mes',
      periodWeekShort: 'sem',
      periodMonthShort: 'mes',
      doneThisWeek: 'Cumplido esta semana',
      doneThisMonth: 'Cumplido este mes',
      streakUnitDay: 'd',
      streakUnitWeek: 's',
      streakUnitMonth: 'm',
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
      filterAll: 'Todos',
      completedToday: 'Hoy',
      bestStreak: 'Mejor racha',
      activeCount: 'Activos',
      consistency: 'Consistencia',
      todayLabel: 'Hoy',
      weeklyMatrix: 'Últimos 7 días',
      filterBoolean: 'Sí / No',
      filterDiscrete: 'Contadores',
      activeHabitsWord: 'hábitos',
      activeWord: 'activos',
      collectiveStreakLabel: 'racha 100%',
      collectiveFulfilled: 'cumplidos',
      filteringByDate: 'Filtrando día',
      backToToday: 'Volver a hoy',
      heatmapRangeLabel: 'Gráfico de la tarjeta',
      rangeWeek: 'Semana',
      rangeMonth: 'Mes',
      rangeYear: 'Año',
      rangeCustom: 'Personalizado',
      complianceLabel: 'cumplimiento',
      avgShort: 'Media',
      minShort: 'Mín',
      maxShort: 'Máx',
      sortCoverageDesc: 'Mayor cobertura',
      sortCoverageAsc: 'Menor cobertura',
      sortCustom: 'Personalizado',
      dragToReorder: 'Arrastra para reordenar',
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
      recordedToday: 'Registrados hoy',
      activeCount: 'Estados activos',
      selectStateHint: 'Selecciona un estado para inspeccionar su evolución.',
      todayValue: 'Valor',
      linkedGoals: 'Metas vinculadas',
      activeStatesWord: 'estados',
      activeWord: 'activos',
      chartRangeLabel: 'Gráfico de la tarjeta',
      rangeWeek: 'Semana',
      rangeMonth: 'Mes',
      rangeYear: 'Año',
      rangeCustom: 'Personalizado',
      minLabel: 'Mínimo',
      maxLabel: 'Máximo',
      sortAvgDesc: 'Mayor media',
      sortAvgAsc: 'Menor media',
    },
    goals: {
      title: 'Metas',
      newGoal: 'Nueva meta',
      editGoal: 'Editar meta',
      empty: 'No hay metas en este filtro. Crea la primera con +.',
      filterAll: 'Todas',
      statusDraft: 'Borrador',
      statusActive: 'Activa',
      statusCompleted: 'Completada',
      statusAbandoned: 'Abandonada',
      typeMilestones: 'Hitos',
      typeHabit: 'Hábito',
      typeState: 'Estado',
      titleLabel: 'Título',
      titlePlaceholder: 'Ej. Publicar versión beta',
      descriptionLabel: 'Descripción (opcional)',
      descriptionPlaceholder: 'Contexto breve de la meta...',
      startDateLabel: 'Fecha de inicio',
      deadlineLabel: 'Fecha límite',
      recurrenceLabel: 'Frecuencia',
      recurrenceNone: 'Puntual',
      recurrenceWeekly: 'Semanal',
      recurrenceMonthly: 'Mensual',
      autoResetWeeklyHint: 'Sin fecha fin · reinicio cada lunes',
      autoResetMonthlyHint: 'Sin fecha fin · reinicio el día 1',
      periodWeekBadge: 'SEM',
      periodMonthBadge: 'MES',
      computationLabel: 'Mecanismo de cómputo',
      milestonesLabel: 'Hitos',
      addMilestone: '+ Hito',
      milestonePlaceholder: 'Describe el hito...',
      linkedHabitLabel: 'Hábito vinculado',
      linkedStateLabel: 'Estado vinculado',
      targetValueLabel: 'Objetivo numérico',
      directionLabel: 'Criterio de objetivo',
      directionAtLeast: 'Al menos (≥)',
      directionAtMost: 'Como máximo (≤)',
      noHabitsAvailable: 'Crea un hábito primero para vincularlo.',
      noStatesAvailable: 'Crea un estado primero para vincularlo.',
      activateAction: 'Activar',
      completeAction: 'Completar',
      abandonAction: 'Abandonar',
      reopenAction: 'Reabrir',
      toDraftAction: 'Borrador',
      deleteConfirm: '¿Eliminar esta meta permanentemente?',
      milestonesShort: 'hitos',
      noDataYet: 'Sin registros',
      deadlineLabelShort: 'Límite',
      save: 'Guardar',
      cancel: 'Cancelar',
      requiredDeadlineError: 'La fecha límite es obligatoria.',
      invalidDatesError: 'La fecha límite no puede ser anterior a la de inicio.',
      invalidTargetError: 'El objetivo numérico no es válido para la escala elegida.',
      selectEntityError: 'Selecciona un hábito o estado vinculado.',
      dueToday: 'Hoy',
      overdueDays: 'Vencida',
      daysLeft: 'd',
      boardView: 'Tablero',
      listView: 'Lista',
      allTypes: 'Todos',
      nearestDeadline: 'Próximo límite',
      avgProgress: 'Progreso medio',
      moreActions: 'Más acciones',
      activeGoalsWord: 'metas',
      activeWord: 'activas',
      sortProgressDesc: 'Mayor progreso',
      sortProgressAsc: 'Menor progreso',
      sortDeadlineAsc: 'Próximo límite',
      sortCustom: 'Personalizado',
    },
    analytics: {
      title: 'Analítica y Grafo',
      tabHabits: 'Hábitos',
      tabStates: 'Estados',
      tabGraph: 'Grafo de Relaciones',
      tabGraphShort: 'Grafo',
      refresh: 'Actualizar',
      range1d: 'Diaria',
      range7d: 'Última semana',
      range30d: 'Último mes',
      range90d: 'Últimos 3 meses',
      range180d: 'Últimos 6 meses',
      range365d: 'Último año',
      rangeAll: 'Histórico',
      rangeCustom: 'Personalizado',
      addWidget: 'Nuevo widget',
      editWidget: 'Editar widget',
      deleteWidget: 'Mantén para borrar',
      widgetTitleLabel: 'Título',
      widgetDescLabel: 'Descripción',
      widgetChartLabel: 'Gráfico',
      widgetRangeLabel: 'Rango',
      widgetSizeLabel: 'Tamaño',
      chartRings: 'Anillos',
      chartBar: 'Barras',
      chartArea: 'Área',
      chartHeatmap: 'Heatmap',
      chartStacked: 'Barra apilada',
      chartKpi: 'KPI',
      chartTodo: 'Lista de tareas (TO-DO)',
      chartGoalCard: 'Meta destacada',
      chartHabitCard: 'Hábito destacado',
      chartStateCard: 'Estado destacado',
      chartGroupSummary: 'Pulso del bloque',
      chartGroupActions: 'Rutina diaria',
      kpiSourceLabel: 'Origen',
      kpiMetricLabel: 'Métrica',
      kpiSourceGlobal: 'Global',
      kpiCompletedDays: 'Días completados',
      kpiCurrentStreak: 'Racha actual',
      kpiMaxStreak: 'Racha máxima',
      kpiConsistencyRate: 'Cobertura %',
      kpiTotalVolume: 'Total acumulado',
      kpiStateAverage: 'Media',
      kpiStateMin: 'Mínimo',
      kpiStateMax: 'Máximo',
      kpiStateCoverage: 'Cobertura %',
      kpiGoalProgress: 'Progreso %',
      kpiGoalDaysLeft: 'Días restantes',
      kpiGoalsAvgProgress: 'Progreso medio metas %',
      groupPulseDone: 'completado',
      groupRoutineToday: 'hoy',
      todoPlaceholder: 'Nueva tarea... (Intro)',
      todoEmpty: 'Sin tareas pendientes.',
      todoUndoHint: 'Pulsa para desmarcar (2 s)',
      todoPendingCount: 'pendientes',
      groupMembersLabel: 'Miembros del conjunto',
      groupSelectedCount: 'seleccionados',
      groupEmpty: 'Edita este widget para elegir elementos.',
      groupSelectGoal: 'Selecciona una meta',
      allowedSizesLabel: 'Tamaños permitidos',
      moreItems: 'más',
      goalNextMilestone: 'Siguiente hito',
      stateOmitShort: 'Omitir',
      groupTypeReadOnly: 'Solo lectura',
      groupTypeInteractive: 'Interactivo',
      toggleGallery: 'Mostrar u ocultar galería de widgets',
      galleryTitle: 'Galería de widgets',
      galleryHint: 'Arrastra un widget al tablero o pulsa +',
      galleryFilterAll: 'Todos',
      galleryFilterInteractive: 'Interactivos',
      galleryFilterReadOnly: 'Lectura',
      flipToView: 'Volver y guardar',
      currentStreak: 'Racha actual',
      maxStreak: 'Racha máxima',
      consistency30d: 'Consistencia (30d)',
      totalCompleted: 'Días completados',
      heatmapMonthly: 'Mensual',
      heatmapAnnual: 'Anual',
      daysLabel: 'días',
      noHabits: 'No hay hábitos creados todavía.',
      noStates: 'No hay estados creados todavía.',
      noStatePoints: 'Aún no hay registros históricos para este estado.',
      avgLabel: 'Media',
      minLabel: 'Mínimo',
      maxLabel: 'Máximo',
      recordedDays: 'Días registrados',
      linkedGoalsTitle: 'Metas vinculadas',
      omittedNote: 'Los días omitidos (null) rompen el trazo; 0 se grafica como valor real.',
      graphEmpty: 'Aún no hay nodos suficientes para construir el grafo.',
      graphFilters: 'Filtros',
      hideIsolated: 'Ocultar aislados',
      resetLayout: 'Centrar',
      selectedNode: 'Nodo seleccionado',
      connections: 'Conexiones',
      nodeHabit: 'Hábito',
      nodeState: 'Estado',
      nodeGoal: 'Meta',
      nodeJournal: 'Diario',
      nodeTag: '#Etiqueta',
      edgeGoalLink: 'Meta → Métrica',
      edgeReference: 'Referencia',
      edgeTag: 'Etiqueta',
    },
    ui: {
      cmdPlaceholder: 'Ir a una vista, acción o buscar en tu diario...',
      cmdEmpty: 'Sin resultados para esta búsqueda.',
      cmdGroupNav: 'Navegación',
      cmdGroupActions: 'Acciones rápidas',
      cmdGroupJournal: 'En tu diario',
      cmdNewSection: 'Nueva sección en el diario',
      cmdToggleLeft: 'Mostrar u ocultar árbol de diarios',
      cmdToggleRight: 'Mostrar u ocultar inspector lateral',
      cmdToggleLang: 'Cambiar idioma (ES / EN)',
      cmdShortcuts: 'Ver atajos de teclado',
      profileVault: 'Bóveda activa',
      profileAccent: 'Acento',
      profileLanguage: 'Idioma',
      profileOpenSettings: 'Ajustes completos',
      profileShortcuts: 'Atajos de teclado',
      profileManual: 'Manual de instrucciones',
      profileManualSoon: 'Manual de instrucciones (próximamente)',
      profileConnected: 'IPC conectado',
      profileOffline: '100% local',
      profileSoundOn: 'Sonidos activos',
      profileSoundOff: 'Sonidos silenciados',
      dailyPulse: 'Pulso del día',
      pulseHabits: 'Hábitos',
      pulseStates: 'Estados',
      pulseGoals: 'Metas',
      tabOverview: 'Resumen',
      overviewGoalsDist: 'Distribución de metas',
      overviewUpcoming: 'Próximas a vencer',
      overviewBestStreak: 'Mejor racha activa',
      overviewActiveGoals: 'metas activas',
      overviewNoGoals: 'Crea tu primera meta desde el Diario.',
      overviewActivity14d: 'Actividad (14d)',
      overviewViewAll: 'Ver detalle →',
      graphZoomIn: 'Acercar',
      graphZoomOut: 'Alejar',
      shortcutsTitle: 'Atajos de teclado',
      shortcutsSubtitle: 'Navega por CADENZE sin soltar el teclado.',
      shortcutsGroupNav: 'Navegación',
      shortcutsGroupJournal: 'Diario y Paneles',
      shortcutsGroupSystem: 'Sistema',
      shortcutPalette: 'Paleta de comandos',
      shortcutPaletteDesc: 'Busca vistas, acciones rápidas o entradas de tu diario.',
      shortcutNavDashboard: 'Diario',
      shortcutNavDashboardDesc: 'Vista principal con editor continuo, hábitos y estados del día.',
      shortcutNavHabits: 'Hábitos',
      shortcutNavHabitsDesc: 'Studio de hábitos, rachas y adherencia.',
      shortcutNavStates: 'Estados',
      shortcutNavStatesDesc: 'Studio de métricas subjetivas y evolución temporal.',
      shortcutNavGoals: 'Metas',
      shortcutNavGoalsDesc: 'Lista y tablero Kanban de objetivos y hitos.',
      shortcutNavAnalytics: 'Analítica',
      shortcutNavAnalyticsDesc: 'Bento Grid 2D, mapas de calor y grafo de relaciones.',
      shortcutNavManual: 'Manual',
      shortcutNavManualDesc: 'Guía completa del sistema, páginas, componentes y atajos.',
      shortcutNavSettings: 'Ajustes',
      shortcutNavSettingsDesc: 'Perfil, apariencia, tipografía del diario y bóveda.',
      shortcutToggleLeft: 'Barra lateral de diarios',
      shortcutToggleLeftDesc: 'Muestra u oculta el árbol de diarios en el Dashboard.',
      shortcutToggleRight: 'Inspector lateral',
      shortcutToggleRightDesc: 'Muestra u oculta el panel de hábitos y estados en el Dashboard.',
      shortcutNewSection: 'Nueva sección en el diario',
      shortcutNewSectionDesc: 'Inserta un bloque con la hora actual (HH:mm) y el separador activo.',
      shortcutHelp: 'Guía de atajos',
      shortcutHelpDesc: 'Abre o cierra esta ventana de referencia rápida.',
      shortcutEscape: 'Cerrar ventana activa',
      shortcutEscapeDesc: 'Cierra la paleta de comandos o el modal abierto.',
      toggleManualIndex: 'Mostrar u ocultar índice del manual',
      filterSortLabel: 'Orden',
      filterStatusLabel: 'Estado',
      filterRangeLabel: 'Rango',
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
      manual: 'Manual',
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
      surfaceStyleLabel: 'Surface style',
      surfaceStyleGlass: 'Liquid Glass',
      surfaceStyleSolid: 'Solid',
      surfaceStyleHint:
        'Minimal frosted obsidian glass with native translucency. Respects system accessibility.',
      soundLabel: 'Interface sounds',
      soundHint: 'Locally synthesized micro-sounds for actions, milestones and navigation.',
      soundVolumeLabel: 'Volume',
      soundPreviewBtn: 'Test',
      soundOn: 'On',
      soundOff: 'Muted',
      glassIntensityLabel: 'Liquid Glass',
      glassPresetSolid: 'Solid',
      glassPresetBalanced: 'Balanced',
      glassPresetMax: 'Max',
      accentColorLabel: 'Accent color',
      languageLabel: 'System language',
      spanish: 'Spanish',
      english: 'English',
      journalTitle: 'Journal & Typography',
      journalFontLabel: 'Journal typography',
      journalFontPrimary: 'Sora (Primary)',
      journalFontSecondary: 'Source Code Pro (Secondary)',
      journalFontSample: 'Daily reflection — sustained focus and mental clarity.',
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
      shortcutsCardTitle: 'Keyboard shortcuts',
      shortcutsCardHint: 'Browse all available commands across modules.',
      openShortcutsBtn: 'View all shortcuts',
    },
    journal: {
      title: 'Journal',
      today: 'Today',
      journalsLabel: 'Journals',
      addSection: '+ Section',
      deleteSection: 'Delete section',
      deleteDayHold: 'Hold to delete this day',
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
      thresholdDailyLabel: 'Daily target',
      thresholdWeeklyLabel: 'Weekly target',
      thresholdMonthlyLabel: 'Monthly target',
      periodThisWeek: 'this week',
      periodThisMonth: 'this month',
      periodWeekShort: 'wk',
      periodMonthShort: 'mo',
      doneThisWeek: 'Done this week',
      doneThisMonth: 'Done this month',
      streakUnitDay: 'd',
      streakUnitWeek: 'w',
      streakUnitMonth: 'm',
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
      filterAll: 'All',
      completedToday: 'Today',
      bestStreak: 'Best streak',
      activeCount: 'Active',
      consistency: 'Consistency',
      todayLabel: 'Today',
      weeklyMatrix: 'Last 7 days',
      filterBoolean: 'Yes / No',
      filterDiscrete: 'Counters',
      activeHabitsWord: 'habits',
      activeWord: 'active',
      collectiveStreakLabel: '100% streak',
      collectiveFulfilled: 'completed',
      filteringByDate: 'Filtering day',
      backToToday: 'Back to today',
      heatmapRangeLabel: 'Card heatmap range',
      rangeWeek: 'Week',
      rangeMonth: 'Month',
      rangeYear: 'Year',
      rangeCustom: 'Custom',
      complianceLabel: 'compliance',
      avgShort: 'Avg',
      minShort: 'Min',
      maxShort: 'Max',
      sortCoverageDesc: 'Highest coverage',
      sortCoverageAsc: 'Lowest coverage',
      sortCustom: 'Custom',
      dragToReorder: 'Drag to reorder',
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
      recordedToday: 'Logged today',
      activeCount: 'Active states',
      selectStateHint: 'Select a state to inspect its evolution.',
      todayValue: 'Value',
      linkedGoals: 'Linked goals',
      activeStatesWord: 'states',
      activeWord: 'active',
      chartRangeLabel: 'Card chart range',
      rangeWeek: 'Week',
      rangeMonth: 'Month',
      rangeYear: 'Year',
      rangeCustom: 'Custom',
      minLabel: 'Min',
      maxLabel: 'Max',
      sortAvgDesc: 'Highest average',
      sortAvgAsc: 'Lowest average',
    },
    goals: {
      title: 'Goals',
      newGoal: 'New goal',
      editGoal: 'Edit goal',
      empty: 'No goals match this filter. Create your first one with +.',
      filterAll: 'All',
      statusDraft: 'Draft',
      statusActive: 'Active',
      statusCompleted: 'Completed',
      statusAbandoned: 'Abandoned',
      typeMilestones: 'Milestones',
      typeHabit: 'Habit',
      typeState: 'State',
      titleLabel: 'Title',
      titlePlaceholder: 'e.g. Ship beta release',
      descriptionLabel: 'Description (optional)',
      descriptionPlaceholder: 'Short goal context...',
      startDateLabel: 'Start date',
      deadlineLabel: 'Deadline',
      recurrenceLabel: 'Recurrence',
      recurrenceNone: 'One-time',
      recurrenceWeekly: 'Weekly',
      recurrenceMonthly: 'Monthly',
      autoResetWeeklyHint: 'No end date · resets every Monday',
      autoResetMonthlyHint: 'No end date · resets on the 1st',
      periodWeekBadge: 'WK',
      periodMonthBadge: 'MO',
      computationLabel: 'Progress engine',
      milestonesLabel: 'Milestones',
      addMilestone: '+ Milestone',
      milestonePlaceholder: 'Describe milestone...',
      linkedHabitLabel: 'Linked habit',
      linkedStateLabel: 'Linked state',
      targetValueLabel: 'Target value',
      directionLabel: 'Target rule',
      directionAtLeast: 'At least (≥)',
      directionAtMost: 'At most (≤)',
      noHabitsAvailable: 'Create a habit first to link it.',
      noStatesAvailable: 'Create a state first to link it.',
      activateAction: 'Activate',
      completeAction: 'Complete',
      abandonAction: 'Abandon',
      reopenAction: 'Reopen',
      toDraftAction: 'Draft',
      deleteConfirm: 'Delete this goal permanently?',
      milestonesShort: 'milestones',
      noDataYet: 'No logs yet',
      deadlineLabelShort: 'Due',
      save: 'Save',
      cancel: 'Cancel',
      requiredDeadlineError: 'Deadline is required.',
      invalidDatesError: 'Deadline cannot be earlier than start date.',
      invalidTargetError: 'Target value is invalid for the selected scale.',
      selectEntityError: 'Select a linked habit or state.',
      dueToday: 'Today',
      overdueDays: 'Overdue',
      daysLeft: 'd',
      boardView: 'Board',
      listView: 'List',
      allTypes: 'All',
      nearestDeadline: 'Next deadline',
      avgProgress: 'Avg progress',
      moreActions: 'More actions',
      activeGoalsWord: 'goals',
      activeWord: 'active',
      sortProgressDesc: 'Highest progress',
      sortProgressAsc: 'Lowest progress',
      sortDeadlineAsc: 'Nearest deadline',
      sortCustom: 'Custom',
    },
    analytics: {
      title: 'Analytics & Graph',
      tabHabits: 'Habits',
      tabStates: 'States',
      tabGraph: 'Relationship Graph',
      tabGraphShort: 'Graph',
      refresh: 'Refresh',
      range1d: 'Daily',
      range7d: 'Last week',
      range30d: 'Last month',
      range90d: 'Last 3 months',
      range180d: 'Last 6 months',
      range365d: 'Last year',
      rangeAll: 'All time',
      rangeCustom: 'Custom',
      addWidget: 'New widget',
      editWidget: 'Edit widget',
      deleteWidget: 'Hold to delete',
      widgetTitleLabel: 'Title',
      widgetDescLabel: 'Description',
      widgetChartLabel: 'Chart',
      widgetRangeLabel: 'Range',
      widgetSizeLabel: 'Size',
      chartRings: 'Rings',
      chartBar: 'Bars',
      chartArea: 'Area',
      chartHeatmap: 'Heatmap',
      chartStacked: 'Stacked bar',
      chartKpi: 'KPI',
      chartTodo: 'To-Do List',
      chartGoalCard: 'Meta destacada',
      chartHabitCard: 'Hábito destacado',
      chartStateCard: 'Estado destacado',
      chartGroupSummary: 'Pulso del bloque',
      chartGroupActions: 'Rutina diaria',
      kpiSourceLabel: 'Origen',
      kpiMetricLabel: 'Métrica',
      kpiSourceGlobal: 'Global',
      kpiCompletedDays: 'Días completados',
      kpiCurrentStreak: 'Racha actual',
      kpiMaxStreak: 'Racha máxima',
      kpiConsistencyRate: 'Cobertura %',
      kpiTotalVolume: 'Total acumulado',
      kpiStateAverage: 'Media',
      kpiStateMin: 'Mínimo',
      kpiStateMax: 'Máximo',
      kpiStateCoverage: 'Cobertura %',
      kpiGoalProgress: 'Progreso %',
      kpiGoalDaysLeft: 'Días restantes',
      kpiGoalsAvgProgress: 'Progreso medio metas %',
      groupPulseDone: 'completado',
      groupRoutineToday: 'hoy',
      todoPlaceholder: 'New task... (Enter)',
      todoEmpty: 'No pending tasks.',
      todoUndoHint: 'Click to undo (2 s)',
      todoPendingCount: 'pending',
      groupMembersLabel: 'Group members',
      groupSelectedCount: 'selected',
      groupEmpty: 'Edit this widget to pick items.',
      groupSelectGoal: 'Select a goal',
      allowedSizesLabel: 'Allowed sizes',
      moreItems: 'more',
      goalNextMilestone: 'Next milestone',
      stateOmitShort: 'Omit',
      groupTypeReadOnly: 'Read-only',
      groupTypeInteractive: 'Interactive',
      toggleGallery: 'Toggle widget gallery',
      galleryTitle: 'Widget gallery',
      galleryHint: 'Drag a widget onto the board or click +',
      galleryFilterAll: 'All',
      galleryFilterInteractive: 'Interactive',
      galleryFilterReadOnly: 'Read-only',
      flipToView: 'Flip back & save',
      currentStreak: 'Current streak',
      maxStreak: 'Best streak',
      consistency30d: 'Consistency (30d)',
      totalCompleted: 'Completed days',
      heatmapMonthly: 'Monthly',
      heatmapAnnual: 'Annual',
      daysLabel: 'days',
      noHabits: 'No habits created yet.',
      noStates: 'No states created yet.',
      noStatePoints: 'No historical logs for this state yet.',
      avgLabel: 'Average',
      minLabel: 'Min',
      maxLabel: 'Max',
      recordedDays: 'Recorded days',
      linkedGoalsTitle: 'Linked goals',
      omittedNote: 'Omitted days (null) break the line; 0 is plotted as a real value.',
      graphEmpty: 'Not enough nodes yet to render the graph.',
      graphFilters: 'Filters',
      hideIsolated: 'Hide isolated',
      resetLayout: 'Reset',
      selectedNode: 'Selected node',
      connections: 'Connections',
      nodeHabit: 'Habit',
      nodeState: 'State',
      nodeGoal: 'Goal',
      nodeJournal: 'Journal',
      nodeTag: '#Tag',
      edgeGoalLink: 'Goal → Metric',
      edgeReference: 'Reference',
      edgeTag: 'Tag',
    },
    ui: {
      cmdPlaceholder: 'Jump to a view, action or search journal...',
      cmdEmpty: 'No matching commands or entries.',
      cmdGroupNav: 'Navigation',
      cmdGroupActions: 'Quick actions',
      cmdGroupJournal: 'Journal matches',
      cmdNewSection: 'New journal section',
      cmdToggleLeft: 'Toggle journal sidebar',
      cmdToggleRight: 'Toggle right inspector',
      cmdToggleLang: 'Switch language (ES / EN)',
      cmdShortcuts: 'View keyboard shortcuts',
      profileVault: 'Active vault',
      profileAccent: 'Accent',
      profileLanguage: 'Language',
      profileOpenSettings: 'Full settings',
      profileShortcuts: 'Keyboard shortcuts',
      profileManual: 'User manual',
      profileManualSoon: 'Instruction manual (coming soon)',
      profileConnected: 'IPC connected',
      profileOffline: '100% local',
      profileSoundOn: 'Sounds on',
      profileSoundOff: 'Sounds muted',
      dailyPulse: 'Daily pulse',
      pulseHabits: 'Habits',
      pulseStates: 'States',
      pulseGoals: 'Goals',
      tabOverview: 'Overview',
      overviewGoalsDist: 'Goals breakdown',
      overviewUpcoming: 'Upcoming deadlines',
      overviewBestStreak: 'Best active streak',
      overviewActiveGoals: 'active goals',
      overviewNoGoals: 'Create your first goal in the Journal view.',
      overviewActivity14d: 'Activity (14d)',
      overviewViewAll: 'Details →',
      graphZoomIn: 'Zoom in',
      graphZoomOut: 'Zoom out',
      shortcutsTitle: 'Keyboard shortcuts',
      shortcutsSubtitle: 'Move through CADENZE without leaving the keyboard.',
      shortcutsGroupNav: 'Navigation',
      shortcutsGroupJournal: 'Journal & Panels',
      shortcutsGroupSystem: 'System',
      shortcutPalette: 'Command palette',
      shortcutPaletteDesc: 'Jump to views, quick actions or search your journal entries.',
      shortcutNavDashboard: 'Journal',
      shortcutNavDashboardDesc: 'Main view with continuous editor, daily habits and states.',
      shortcutNavHabits: 'Habits',
      shortcutNavHabitsDesc: 'Habits studio, streaks and adherence.',
      shortcutNavStates: 'States',
      shortcutNavStatesDesc: 'Subjective metrics studio and trend charts.',
      shortcutNavGoals: 'Goals',
      shortcutNavGoalsDesc: 'List and Kanban board for goals and milestones.',
      shortcutNavAnalytics: 'Analytics',
      shortcutNavAnalyticsDesc: '2D Bento Grid, heatmaps and relationship graph.',
      shortcutNavManual: 'Manual',
      shortcutNavManualDesc: 'Complete guide to the system, pages, components and shortcuts.',
      shortcutNavSettings: 'Settings',
      shortcutNavSettingsDesc: 'Profile, appearance, journal typography and vault.',
      shortcutToggleLeft: 'Journal sidebar',
      shortcutToggleLeftDesc: 'Show or hide the journal tree in the Dashboard.',
      shortcutToggleRight: 'Right inspector',
      shortcutToggleRightDesc: 'Show or hide the habits and states panel in the Dashboard.',
      shortcutNewSection: 'New journal section',
      shortcutNewSectionDesc: 'Insert a block with current time (HH:mm) and active separator.',
      shortcutHelp: 'Shortcuts guide',
      shortcutHelpDesc: 'Toggle this quick-reference keyboard modal.',
      shortcutEscape: 'Close active overlay',
      shortcutEscapeDesc: 'Dismiss the command palette or open modal.',
      toggleManualIndex: 'Toggle manual index',
      filterSortLabel: 'Sort',
      filterStatusLabel: 'Status',
      filterRangeLabel: 'Range',
    },
    placeholders: {
      dashboardTitle: 'Daily Hub',
      dashboardDesc: 'Continuous journal editor, daily habits, states and active goals.',
      analyticsTitle: 'Analytics & Graph',
      analyticsDesc: 'Streaks, monthly heatmaps, state evolution and relationship graph.',
    },
  },
};
