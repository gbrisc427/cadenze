import type { Language } from '@cadenze/shared';

export type ManualGroupId = 'system' | 'pages' | 'commands';

export interface ManualSectionMeta {
  id: string;
  groupId: ManualGroupId;
  title: string;
  badge: string;
  summary: string;
  keywords: string[];
}

export interface ManualGroupMeta {
  id: ManualGroupId;
  title: string;
  sections: ManualSectionMeta[];
}

export interface ManualBullet {
  title: string;
  body: string;
}

export interface ManualXaiBlock {
  title: string;
  points: string[];
}

export interface ManualVaultEntry {
  path: string;
  role: string;
  detail: string;
}

export interface ManualSettingRef {
  key: string;
  label: string;
  values: string;
  effect: string;
}

export interface ManualContent {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  indexLabel: string;
  searchPlaceholder: string;
  emptySearch: string;
  toggleIndexTooltip: string;
  groups: ManualGroupMeta[];
  system: {
    overviewCards: ManualBullet[];
    overviewFlow: string[];
    overviewXai: ManualXaiBlock;
    vaultTitle: string;
    vaultEntries: ManualVaultEntry[];
    rulesTitle: string;
    rules: ManualBullet[];
  };
  pages: {
    dashboard: {
      route: string;
      intro: string;
      bullets: ManualBullet[];
      xai: ManualXaiBlock;
      demoTitle: string;
      demoCaption: string;
      sampleHeading: string;
      sampleBody: string;
      sampleTags: string;
      badges: { saved: string; readonly: string; unlocked: string };
      ringLabels: { habits: string; states: string; goals: string };
    };
    habits: {
      route: string;
      intro: string;
      bullets: ManualBullet[];
      xai: ManualXaiBlock;
      demoTitle: string;
      demoCaption: string;
      booleanHabitName: string;
      discreteHabitName: string;
      discreteUnit: string;
      holdLabel: string;
      holdingLabel: string;
      holdConfirmed: string;
    };
    states: {
      route: string;
      intro: string;
      bullets: ManualBullet[];
      xai: ManualXaiBlock;
      demoTitle: string;
      demoCaption: string;
      stateName: string;
      omitBtn: string;
      setZeroBtn: string;
      restoreBtn: string;
      comparisonTitle: string;
      omitMath: string;
      zeroMath: string;
    };
    goals: {
      route: string;
      intro: string;
      bullets: ManualBullet[];
      xai: ManualXaiBlock;
      demoTitle: string;
      demoCaption: string;
      viewTabs: { list: string; board: string };
      statesLegendTitle: string;
      states: Array<{ id: string; label: string; desc: string }>;
      sampleGoals: {
        milestoneTitle: string;
        milestoneDesc: string;
        milestones: string[];
        habitTitle: string;
        habitDesc: string;
        habitEntity: string;
        stateTitle: string;
        stateDesc: string;
        stateEntity: string;
        abandonedTitle: string;
        abandonedDesc: string;
      };
    };
    analytics: {
      route: string;
      intro: string;
      bullets: ManualBullet[];
      xai: ManualXaiBlock;
      demoTitle: string;
      demoCaption: string;
      gridLegend: string;
      resizeModes: ManualBullet[];
      graphLegendTitle: string;
      graphLegend: ManualBullet[];
    };
    settings: {
      route: string;
      intro: string;
      bullets: ManualBullet[];
      xai: ManualXaiBlock;
      demoTitle: string;
      demoCaption: string;
      inputLabel: string;
      inputHint: string;
      openSettingsBtn: string;
    };
  };
  commands: {
    intro: string;
    paletteBullets: ManualBullet[];
    openPaletteBtn: string;
    openShortcutsBtn: string;
    controlsTitle: string;
    controls: ManualBullet[];
    settingsTableTitle: string;
    settingsTableHeaders: { key: string; setting: string; values: string; effect: string };
    settingsRows: ManualSettingRef[];
  };
}

export const MANUAL_CONTENT: Record<Language, ManualContent> = {
  es: {
    heroEyebrow: 'CADENZE · MANUAL DE USO · BETA v0.1',
    heroTitle: 'Cómo funciona CADENZE, paso a paso',
    heroSubtitle:
      'Aquí tienes una guía clara de todo el sistema: cómo se guardan tus datos en tu equipo, qué hace cada pantalla con sus tarjetas reales, cómo se calcula cada cifra y qué atajos tienes disponibles.',
    indexLabel: 'ÍNDICE',
    searchPlaceholder: 'Buscar en el manual...',
    emptySearch: 'No hay ninguna sección que coincida.',
    toggleIndexTooltip: 'Mostrar u ocultar el índice del manual',
    groups: [
      {
        id: 'system',
        title: '1. Sistema al completo',
        sections: [
          {
            id: 'system-overview',
            groupId: 'system',
            title: 'Qué es y cómo trabaja',
            badge: 'Base',
            summary: 'La idea detrás de CADENZE y por qué todo ocurre en tu ordenador sin depender de la nube.',
            keywords: ['sistema', 'filosofia', 'local', 'sin conexion', 'boveda', 'privacidad', 'arquitectura'],
          },
          {
            id: 'system-vault',
            groupId: 'system',
            title: 'Cómo se guarda tu bóveda',
            badge: 'Datos',
            summary: 'Qué carpetas y archivos se crean dentro de tu bóveda para los diarios y tus registros.',
            keywords: ['boveda', 'carpetas', 'archivos', 'diarios', 'json', 'markdown', 'configuracion'],
          },
          {
            id: 'system-rules',
            groupId: 'system',
            title: 'Reglas de seguridad y cálculo',
            badge: 'Reglas',
            summary: 'Protección ante cierres inesperados, límite de fechas futuras y la diferencia entre omitir y marcar cero.',
            keywords: ['reglas', 'seguridad', 'guardado', 'cero', 'omitir', 'futuro', 'proteccion', '2mb'],
          },
        ],
      },
      {
        id: 'pages',
        title: '2. Páginas y componentes',
        sections: [
          {
            id: 'page-dashboard',
            groupId: 'pages',
            title: 'Diario',
            badge: '⌘1',
            summary: 'Tu espacio diario de escritura con bloques por hora, paneles plegables y resumen del día.',
            keywords: ['diario', 'escritura', 'bloques', 'separador', 'hora', 'anillos', 'pulso', 'exportar', 'zip'],
          },
          {
            id: 'page-habits',
            groupId: 'pages',
            title: 'Hábitos',
            badge: '⌘2',
            summary: 'Seguimiento de hábitos de sí/no y de contador, rachas, adherencia, filtros y borrado seguro.',
            keywords: ['habitos', 'contador', 'interruptor', 'racha', 'llama', 'cobertura', 'adherencia', 'borrar', 'archivar'],
          },
          {
            id: 'page-states',
            groupId: 'pages',
            title: 'Estados',
            badge: '⌘3',
            summary: 'Tarjetas anchas con selector de barras, gráfica de evolución y distinción real entre omitir y cero.',
            keywords: ['estados', 'animo', 'energia', 'barras', 'grafica', 'omitir', 'cero', 'decimales', 'media'],
          },
          {
            id: 'page-goals',
            groupId: 'pages',
            title: 'Metas',
            badge: '⌘4',
            summary: 'Objetivos con fecha límite en vista Lista o Tablero, 4 estados y 3 formas de medir el avance.',
            keywords: ['metas', 'objetivos', 'lista', 'tablero', 'borrador', 'activa', 'completada', 'abandonada', 'hitos'],
          },
          {
            id: 'page-analytics',
            groupId: 'pages',
            title: 'Analítica y Grafo',
            badge: '⌘5',
            summary: 'Cuadrícula flexible de 6 columnas con tarjetas redimensionables y mapa visual de relaciones.',
            keywords: ['analitica', 'resumen', 'grafo', 'cuadricula', 'relaciones', 'mapa de calor', 'etiquetas', 'rango'],
          },
          {
            id: 'page-settings',
            groupId: 'pages',
            title: 'Ajustes y Perfil',
            badge: '⌘,',
            summary: 'Nombre, color de acento, idioma, tipografía del diario, separador horario y cambio de carpeta.',
            keywords: ['ajustes', 'perfil', 'color', 'acento', 'idioma', 'tipografia', 'fuente', 'sora', 'separador', 'carpeta'],
          },
        ],
      },
      {
        id: 'commands',
        title: '3. Comandos y ajustes',
        sections: [
          {
            id: 'commands-palette',
            groupId: 'commands',
            title: 'Paleta de comandos',
            badge: '⌘K',
            summary: 'Busca pantallas, acciones rápidas o textos dentro de tus diarios sin levantar las manos del teclado.',
            keywords: ['comandos', 'paleta', 'buscar', 'acciones', 'teclado'],
          },
          {
            id: 'commands-shortcuts',
            groupId: 'commands',
            title: 'Atajos de teclado',
            badge: '⌘/',
            summary: 'Lista completa de combinaciones rápidas ordenadas por navegación, diario y sistema.',
            keywords: ['atajos', 'teclado', 'combinaciones', 'navegacion', 'esc'],
          },
          {
            id: 'commands-settings-ref',
            groupId: 'commands',
            title: 'Controles y configuración',
            badge: 'Config',
            summary: 'Qué hace cada botón de la barra superior y qué valores se guardan en config.json.',
            keywords: ['controles', 'barra superior', 'configuracion', 'json', 'preferencias', 'referencia'],
          },
        ],
      },
    ],
    system: {
      overviewCards: [
        {
          title: 'Todo conectado en un mismo sitio',
          body: 'CADENZE junta tu diario escrito, el seguimiento de tus hábitos y estados, y el progreso de tus metas. Escribir una nota te ayuda a entender por qué un día rendiste mejor o por qué un hábito se cortó.',
        },
        {
          title: 'Tus datos solo están en tu ordenador',
          body: 'No necesitas cuenta ni conexión a internet. Todo se guarda en la carpeta que elegiste como bóveda, así que puedes hacer copias de seguridad o abrir tus diarios en cualquier lector de texto.',
        },
        {
          title: 'Cambios al momento',
          body: 'Si cambias el idioma entre español e inglés, el color de acento o la tipografía del diario, la aplicación lo aplica enseguida y lo deja guardado para la próxima vez.',
        },
        {
          title: 'Validación antes de guardar',
          body: 'Cada vez que la aplicación lee o escribe un archivo de configuración o de registros, comprueba que los datos tienen el formato correcto para evitar archivos rotos o valores imposibles.',
        },
      ],
      overviewFlow: [
        'Tu carpeta local (.md y .json)',
        'Lectura y escritura segura',
        'Puente interno validado',
        'Pantallas que ves en pantalla',
      ],
      overviewXai: {
        title: 'Por qué está diseñado así',
        points: [
          'Si algún día dejas de usar CADENZE, tus diarios siguen siendo archivos Markdown normales que puedes abrir en cualquier editor.',
          'Separar los datos en archivos mensuales pequeños hace que la aplicación cargue rápido aunque lleves años registrando hábitos y estados.',
          'Como no hay servidores externos, tus reflexiones privadas y tus métricas no salen nunca de tu equipo.',
        ],
      },
      vaultTitle: 'Qué hay dentro de tu bóveda',
      vaultEntries: [
        {
          path: 'journals/AAAA/MM/AAAA-MM-DD.md',
          role: 'Tus diarios en Markdown',
          detail: 'Un archivo por día organizado por año y mes. Cada sección empieza con la hora y tu separador elegido.',
        },
        {
          path: '.cadenze/config.json',
          role: 'Tus preferencias personales',
          detail: 'Guarda tu nombre, idioma, color de acento, tipografía del diario, separador, orden de tarjetas y el diseño de Analítica.',
        },
        {
          path: '.cadenze/habits.json',
          role: 'Lista de hábitos',
          detail: 'Contiene el nombre, tipo (sí/no o contador), frecuencia, objetivo diario y si un hábito está archivado.',
        },
        {
          path: '.cadenze/habit-logs/AAAA-MM.json',
          role: 'Registros mensuales de hábitos',
          detail: 'Almacena lo que completaste cada día del mes y los resúmenes de racha y cumplimiento.',
        },
        {
          path: '.cadenze/states.json',
          role: 'Lista de estados',
          detail: 'Define cada escala con su valor mínimo, máximo, unidad y cuántos decimales quieres usar.',
        },
        {
          path: '.cadenze/state-logs/AAAA-MM.json',
          role: 'Registros mensuales de estados',
          detail: 'Guarda los números medidos cada día o el valor vacío cuando decides omitir una fecha.',
        },
        {
          path: '.cadenze/goals.json',
          role: 'Metas e hitos',
          detail: 'Reúne el estado de cada meta, sus fechas de inicio y límite, sus pasos y sus vínculos con hábitos o estados.',
        },
        {
          path: '.cadenze/journal-index/AAAA-MM.json',
          role: 'Índice de búsqueda del diario',
          detail: 'Guarda títulos, etiquetas (#) y horas para que la búsqueda encuentre resultados al instante.',
        },
      ],
      rulesTitle: 'Reglas que protegen tus datos',
      rules: [
        {
          title: 'Guardado en dos pasos',
          body: 'Primero se escribe un archivo temporal y, solo cuando termina bien, sustituye al original. Si el programa se cierra a mitad de un guardado, tu archivo anterior sigue intacto.',
        },
        {
          title: 'Acceso limitado a tu bóveda',
          body: 'CADENZE comprueba cada ruta antes de abrirla para asegurarse de que nunca lee ni escribe fuera de la carpeta que autorizaste.',
        },
        {
          title: 'Guardado automático tras 5 segundos',
          body: 'Mientras escribes en el diario no se guarda a cada tecla; la aplicación espera 5 segundos de pausa antes de escribir en disco. Cada diario admite hasta 2 MB.',
        },
        {
          title: 'Sin registros en fechas futuras',
          body: 'No puedes marcar hábitos ni estados para mañana ni para días posteriores a hoy. Así las rachas y medias reflejan solo hechos ya ocurridos.',
        },
        {
          title: 'Diarios pasados protegidos',
          body: 'Cuando abres un día anterior entra en modo de solo lectura. Si necesitas corregir algo, debes pulsar para desbloquearlo durante esa sesión.',
        },
        {
          title: 'Omitir no es lo mismo que cero',
          body: 'En los Estados, dejar un día omitido significa que no hubo dato y se excluye de las medias. Marcar un 0 sí cuenta como un valor real medido.',
        },
      ],
    },
    pages: {
      dashboard: {
        route: '/dashboard',
        intro:
          'El Diario es el punto de partida de tu día. Reúne la hoja de escritura en el centro, el árbol de fechas a la izquierda y tus hábitos, estados y metas del día en el panel derecho.',
        bullets: [
          {
            title: 'Escritura por bloques',
            body: 'Haz clic en cualquier bloque para editarlo en formato Markdown. Al salir del bloque, se muestra limpio y formateado para leer con comodidad.',
          },
          {
            title: 'Secciones con hora',
            body: 'Pulsa "+ Sección" o usa ⌘⇧N para abrir un bloque nuevo con la hora actual y tu separador. Así sabes exactamente cuándo escribiste cada idea.',
          },
          {
            title: 'Paneles que se pliegan y se ajustan',
            body: 'Con ⌘B ocultas el árbol de diarios y con ⌘I el panel derecho. El panel derecho también se puede ensanchar arrastrando su borde izquierdo.',
          },
          {
            title: 'Búsqueda y exportación',
            body: 'Encuentra entradas por título, etiqueta (#) o texto libre desde la barra izquierda, y exporta un día suelto en .md o un rango entero en .zip.',
          },
        ],
        xai: {
          title: 'Cómo decide y guarda el Diario',
          points: [
            '¿Por qué no puedo dejar texto encima del primer separador horario? Para mantener una estructura limpia por bloques, cualquier texto suelto por encima del primer separador se retira y aparece un aviso.',
            '¿Cuándo se guarda exactamente? Tras 5 segundos sin teclear, y verás la etiqueta "Guardado" cuando el archivo ya está escrito en disco.',
            '¿Por qué no se muestran imágenes externas? Para mantener la aplicación rápida, privada y totalmente independiente de internet.',
            '¿Por qué un día pasado está bloqueado? Para evitar cambios accidentales en tu historial; si quieres editarlo, solo tienes que confirmar el desbloqueo.',
          ],
        },
        demoTitle: 'Muestra de un bloque y Pulso del día',
        demoCaption: 'El bloque de ejemplo usa la tipografía y el separador que tienes activos ahora mismo en Ajustes. Los anillos son los mismos del panel derecho.',
        sampleHeading: 'Cierre de la tarde',
        sampleBody: 'Hoy cerré la documentación de la versión beta y repasé los hábitos que mejor me están funcionando esta semana.',
        sampleTags: '#diario #claridad #enfoque',
        badges: { saved: 'Guardado', readonly: 'Solo lectura', unlocked: 'Edición autorizada' },
        ringLabels: { habits: 'Hábitos', states: 'Estados', goals: 'Metas' },
      },
      habits: {
        route: '/habits',
        intro:
          'Esta pantalla agrupa todos tus hábitos con un resumen colectivo arriba y una cuadrícula de dos columnas debajo. Desde la cabecera filtras por tipo (Todos, Booleanos, Contadores o Archivados), cambias el orden, ajustas el rango temporal y eliges el día que estás registrando.',
        bullets: [
          {
            title: 'Dos formas de medir un hábito',
            body: 'Los hábitos de sí/no usan un interruptor sencillo. Los de contador muestran un número animado que puedes subir, bajar o editar haciendo clic directamente sobre la cifra.',
          },
          {
            title: 'Resumen en cada tarjeta',
            body: 'Cada tarjeta combina el control del día, un mini mapa de calor (semana, mes o año), el porcentaje de cumplimiento, la racha actual y, en los contadores, media (Ø), mínimo (↓) y máximo (↑).',
          },
          {
            title: 'Ordenar y arrastrar',
            body: 'Puedes ordenar automáticamente por mayor o menor cobertura, o arrastrar las tarjetas para guardar tu orden preferido.',
          },
          {
            title: 'Archivar o borrar con seguridad',
            body: 'Si pausas un hábito, archívalo para conservar su historial. Si decides eliminarlo definitivamente, el botón rojo pide mantener pulsado para evitar borrados por error.',
          },
        ],
        xai: {
          title: 'Cómo se calculan las cifras de Hábitos',
          points: [
            'Porcentaje de cumplimiento: mide qué proporción de días del periodo elegido alcanzaste tu objetivo según la recurrencia (diaria, semanal o mensual).',
            'En hábitos de contador, un día sin registrar cuenta como 0 para la media, el mínimo y el máximo. Si no hiciste nada un día, afecta de forma real a tu promedio.',
            'La llama animada de racha se enciende cuando el hábito está completado en la fecha seleccionada y llevas al menos un día seguido cumpliéndolo.',
            'Si mantienes pulsado el botón de eliminar, solo se confirma cuando la barra roja llega al final; soltar antes cancela la acción.',
          ],
        },
        demoTitle: 'Tarjetas reales de Hábitos (pruébalas)',
        demoCaption: 'Estas dos tarjetas son las mismas de la pantalla /habits: puedes activar el interruptor, cambiar el contador o probar la confirmación mantenida. Nada de esto toca tus datos reales.',
        booleanHabitName: 'Leer 20 minutos',
        discreteHabitName: 'Vasos de agua',
        discreteUnit: 'vasos',
        holdLabel: 'Mantén para eliminar',
        holdingLabel: 'Confirmando...',
        holdConfirmed: 'Eliminación confirmada (solo demostración).',
      },
      states: {
        route: '/states',
        intro:
          'A diferencia de Hábitos, aquí cada estado ocupa todo el ancho en una tarjeta amplia: a la izquierda tienes el valor del día, el selector de barras y las tres cifras resumen (media, mínimo y máximo); a la derecha, la gráfica de evolución del periodo seleccionado. La cabecera muestra cuántos estados tienes activos, cuántos has registrado hoy y el acceso a los archivados.',
        bullets: [
          {
            title: 'Selector de barras y precisión',
            body: 'Arrastra o pulsa sobre las barras verticales para fijar un valor dentro de tu escala. Puedes configurar de 0 a 4 decimales y añadir una unidad como horas o puntos.',
          },
          {
            title: 'Gráfica integrada en cada tarjeta',
            body: 'Muestra tus registros del periodo (semana, mes o año) y te deja pulsar sobre un día concreto para saltar a esa fecha.',
          },
          {
            title: 'Omitir sin ensuciar la media',
            body: 'Si un día no pudiste medir un estado, pulsa el botón de omitir. La tarjeta muestra un fondo rayado discreto para recordarte que ese día está vacío a propósito.',
          },
          {
            title: 'Orden flexible',
            body: 'Ordena por mayor o menor cobertura, por mayor o menor media, o arrastra las tarjetas para colocarlas en tu orden manual.',
          },
        ],
        xai: {
          title: 'Por qué importa distinguir "omitir" de "0"',
          points: [
            'Imagina que registras 8 el lunes, 6 el martes y el miércoles no te apuntas nada.',
            'Si omites el miércoles, CADENZE calcula (8 + 6) ÷ 2 = 7,0 y la gráfica salta ese día sin inventar una línea falsa.',
            'Si registras un 0 el miércoles, CADENZE entiende que tu valor real fue cero y calcula (8 + 6 + 0) ÷ 3 = 4,7.',
            'La misma lógica se aplica al mínimo y al máximo: los días omitidos nunca arrastran el mínimo hacia cero.',
          ],
        },
        demoTitle: 'Tarjeta real de Estados (pruébala)',
        demoCaption: 'Usa los botones rápidos o arrastra las barras para comprobar cómo cambian la media, el fondo rayado y la gráfica real.',
        stateName: 'Nivel de energía',
        omitBtn: 'Omitir día',
        setZeroBtn: 'Registrar 0',
        restoreBtn: 'Poner 7,5',
        comparisonTitle: 'Ejemplo rápido del cálculo',
        omitMath: 'Con día omitido → (8 + 6) ÷ 2 = 7,0',
        zeroMath: 'Con valor 0 → (8 + 6 + 0) ÷ 3 = 4,7',
      },
      goals: {
        route: '/goals',
        intro:
          'Metas reúne tus objetivos con fecha límite. Arriba tienes un resumen general y puedes filtrar por tipo de cálculo, por estado (en vista Lista) y cambiar entre dos vistas: Lista en dos columnas o Tablero de cuatro columnas (Borrador, Activa, Completada y Abandonada).',
        bullets: [
          {
            title: 'Tres formas de calcular el avance',
            body: 'Por hitos (lista de pasos que marcas a mano), por acumulación de un hábito (barra dividida en pequeños tramos) o por seguimiento de un estado (barra continua hacia tu objetivo).',
          },
          {
            title: 'Fecha límite siempre visible',
            body: 'Cada tarjeta muestra un anillo de porcentaje y los días que faltan para la fecha límite (o los días de retraso si ya pasó).',
          },
          {
            title: 'Cuatro estados con aspecto propio',
            body: 'Cada estado se reconoce de un vistazo sin leer etiquetas largas: fondo rayado para Borrador, aspecto estándar para Activa, borde de color de acento para Completada y anillo blanco para Abandonada.',
          },
          {
            title: 'Transiciones desde el menú o arrastrando',
            body: 'En el Tablero puedes arrastrar una tarjeta de una columna a otra para cambiar su estado al momento.',
          },
        ],
        xai: {
          title: 'Cómo calcula y cambia el estado una Meta',
          points: [
            'Metas por hitos: divide los pasos completados entre el total. Por ejemplo, 2 de 3 pasos equivalen al 67 %.',
            'Metas por hábito: suma tus cumplimientos desde la fecha de inicio hasta hoy y los divide por el objetivo marcado.',
            'Metas por estado: compara la media real del periodo (ignorando días omitidos) frente al valor objetivo, ya sea llegar al menos a una cifra o mantenerse por debajo.',
            'Si una meta activa alcanza el 100 %, pasa sola a Completada; si más adelante desmarcas un hito y baja del 100 %, vuelve sola a Activa.',
          ],
        },
        demoTitle: 'Tarjetas reales de Metas (pruébalas)',
        demoCaption: 'Cambia entre vista Lista y vista Tablero. En la meta de hitos puedes abrir la lista y marcar pasos para ver cómo se actualiza el anillo y pasa a Completada al 100 %.',
        viewTabs: { list: 'Lista', board: 'Tablero' },
        statesLegendTitle: 'Cómo distinguir cada estado de un vistazo',
        states: [
          { id: 'DRAFT', label: 'Borrador', desc: 'Fondo rayado. Idea en preparación que todavía no cuenta como activa.' },
          { id: 'ACTIVE', label: 'Activa', desc: 'Tarjeta estándar. Objetivo en marcha con avance y cuenta atrás.' },
          { id: 'COMPLETED', label: 'Completada', desc: 'Borde de color de acento. Alcanzada al 100 %.' },
          { id: 'ABANDONED', label: 'Abandonada', desc: 'Anillo blanco. Detenida a propósito conservando su historial.' },
        ],
        sampleGoals: {
          milestoneTitle: 'Preparar lanzamiento de la beta',
          milestoneDesc: 'Pasos finales antes de compartir la primera versión con pruebas reales.',
          milestones: ['Revisar textos del manual', 'Comprobar exportación en zip', 'Validar en equipo limpio'],
          habitTitle: 'Constancia de lectura',
          habitDesc: 'Acumular 12 sesiones de lectura dentro del mes.',
          habitEntity: 'Leer 20 minutos',
          stateTitle: 'Mejorar nivel de energía',
          stateDesc: 'Mantener una media real de al menos 7,5 puntos.',
          stateEntity: 'Nivel de energía',
          abandonedTitle: 'Reto pausado de escritura',
          abandonedDesc: 'Objetivo detenido para priorizar otras metas este trimestre.',
        },
      },
      analytics: {
        route: '/analytics',
        intro:
          'Analítica te da la vista panorámica con dos pestañas en la barra superior: Resumen y Grafo. En Resumen organizas tus tarjetas sobre una cuadrícula de 6 columnas; en Grafo ves cómo se conectan tus hábitos, estados, metas y notas.',
        bullets: [
          {
            title: 'Cuadrícula libre de 6 columnas',
            body: 'Puedes añadir tarjetas nuevas con el botón "+ Widget", moverlas libremente dejando espacios vacíos y elegir cualquier tamaño desde 1×1 hasta 6×6.',
          },
          {
            title: 'Filtro global o por tarjeta',
            body: 'Desde arriba cambias el rango temporal de todo el panel (7 días, 30 días, año, todo...) o eliges "Personalizado" para que cada tarjeta respete su propio periodo.',
          },
          {
            title: 'Gráficas fieles a tus datos',
            body: 'Los mapas de calor reflejan constancia diaria y las curvas de estados dejan el hueco vacío cuando un día fue omitido.',
          },
          {
            title: 'Grafo de relaciones interactivo',
            body: 'Puedes acercar, alejar y arrastrar el lienzo para explorar qué hábitos impulsan qué metas y qué etiquetas se repiten en tus diarios.',
          },
        ],
        xai: {
          title: 'De dónde salen las gráficas y las líneas del Grafo',
          points: [
            '¿Cuándo manda el filtro global? Si eliges un rango como "30d" en la barra superior, se aplica a las tarjetas del panel. Si seleccionas "Personalizado", cada tarjeta usa el rango que guardaste en su configuración.',
            'En la cuadrícula, cada tarjeta puede redimensionarse desde el borde derecho (solo ancho), el inferior (solo alto) o la esquina inferior derecha (ambos).',
            'En el Grafo, una línea entre Meta y Hábito o Estado existe porque los vinculaste en la meta; una línea entre notas nace de etiquetas (#) o referencias compartidas.',
          ],
        },
        demoTitle: 'Esquema de cuadrícula 6×6 y leyenda del Grafo',
        demoCaption: 'Así se reparten las columnas y los bordes de redimensionado en la pestaña Resumen de /analytics.',
        gridLegend: 'Cuadrícula de 6 columnas · tamaños posibles desde 1×1 hasta 6×6',
        resizeModes: [
          { title: 'Borde derecho', body: 'Cambia únicamente el ancho en columnas (1 a 6).' },
          { title: 'Borde inferior', body: 'Cambia únicamente el alto en filas (1 a 6).' },
          { title: 'Esquina inferior derecha', body: 'Cambia ancho y alto a la vez.' },
        ],
        graphLegendTitle: 'Qué representa cada nodo del Grafo',
        graphLegend: [
          { title: 'Hábito', body: 'Se conecta con las metas que alimenta y las menciones en el diario.' },
          { title: 'Estado', body: 'Se une a las metas que siguen su media en el tiempo.' },
          { title: 'Meta', body: 'Actúa como centro entre hitos, hábitos y estados.' },
          { title: 'Nota o #etiqueta', body: 'Relaciona días del diario que comparten temas.' },
        ],
      },
      settings: {
        route: '/settings',
        intro:
          'Ajustes reúne todas las preferencias en tarjetas claras: tu perfil y la carpeta de la bóveda, la apariencia e idioma, la tipografía y el separador del diario, y el acceso rápido a los atajos.',
        bullets: [
          {
            title: 'Perfil y ubicación de la bóveda',
            body: 'Cambia el nombre que ves en el avatar o mueve la bóveda a otra carpeta con un paso de confirmación antes de recargar.',
          },
          {
            title: 'Color de acento e idioma',
            body: 'Elige uno de los colores predefinidos o cualquier color propio, y cambia entre español e inglés al instante.',
          },
          {
            title: 'Tipografía y separador del diario',
            body: 'Decide si prefieres leer y escribir el diario en Sora (tipografía principal) o Source Code Pro (tipografía monoespaciada) y personaliza el separador horario.',
          },
          {
            title: 'Menú rápido de perfil',
            body: 'Al pulsar tu avatar abajo a la izquierda puedes cambiar el color de acento, alternar el idioma (ES ↔ EN) y abrir con un icono Ajustes, Atajos o este Manual.',
          },
        ],
        xai: {
          title: 'Qué ocurre al guardar un ajuste',
          points: [
            'La mayoría de cambios (color, idioma, tipografía y separador) se aplican al momento y se guardan en .cadenze/config.json.',
            'El cambio de separador afecta a las secciones nuevas que añadas a partir de ese momento; tus diarios antiguos no se reescriben.',
            'Si reubicas la bóveda, primero eliges la carpeta y después confirmas para no cambiar de bóveda por un clic accidental.',
          ],
        },
        demoTitle: 'Campo de texto reutilizado en la aplicación',
        demoCaption: 'Es el mismo campo con etiqueta flotante que encuentras en Ajustes, Hábitos, Estados, Metas y Analítica.',
        inputLabel: 'Separador de prueba',
        inputHint: 'Vista previa:',
        openSettingsBtn: 'Abrir Ajustes',
      },
    },
    commands: {
      intro:
        'Para moverte rápido por CADENZE no hace falta usar siempre el ratón. Desde la paleta de comandos y los atajos globales puedes saltar a cualquier pantalla o plegar paneles en un segundo.',
      paletteBullets: [
        { title: 'Todo en un buscador', body: 'Encuentra vistas, acciones rápidas y coincidencias dentro de tus diarios por título, etiqueta (#) o texto.' },
        { title: 'Solo con teclado', body: 'Muévete con las flechas ↑ y ↓, pulsa Intro para abrir la opción elegida y Escape para cerrar.' },
        { title: 'Solo muestra lo disponible', body: 'Las pantallas y acciones que dependen de tu bóveda aparecen únicamente cuando hay una bóveda abierta.' },
      ],
      openPaletteBtn: 'Abrir paleta',
      openShortcutsBtn: 'Abrir guía de atajos',
      controlsTitle: 'Qué hace cada control fijo de la ventana',
      controls: [
        { title: 'Botón izquierdo (⌘B)', body: 'Aparece en Diario y Manual. Sirve para plegar o desplegar la barra lateral izquierda.' },
        { title: 'Buscador central (⌘K)', body: 'Abre la paleta de comandos y busca en tus diarios desde cualquier pantalla.' },
        { title: 'Botón ES / EN', body: 'Alterna al instante entre español e inglés y lo deja guardado.' },
        { title: 'Icono de teclado (⌘/)', body: 'Abre la ventana de atajos que ilumina las teclas según las pulsas.' },
        { title: 'Botón derecho (⌘I)', body: 'Aparece en Diario. Muestra u oculta el panel de hábitos, estados y metas del día.' },
        { title: 'Barra lateral de iconos (⌘1..⌘5)', body: 'Acceso directo a Diario, Hábitos, Estados, Metas y Analítica.' },
        { title: 'Avatar inferior izquierdo', body: 'Abre el menú rápido con acento, cambio de idioma e iconos hacia Ajustes, Atajos y Manual.' },
      ],
      settingsTableTitle: 'Valores guardados en .cadenze/config.json',
      settingsTableHeaders: {
        key: 'Campo',
        setting: 'Preferencia',
        values: 'Valores posibles',
        effect: 'Qué cambia',
      },
      settingsRows: [
        { key: 'username', label: 'Nombre', values: '1 a 64 caracteres', effect: 'Nombre mostrado en el perfil y en el avatar.' },
        { key: 'language', label: 'Idioma', values: 'es | en', effect: 'Idioma activo de toda la interfaz.' },
        { key: 'accentColor', label: 'Color de acento', values: 'Hexadecimal #RRGGBB', effect: 'Color principal de bordes activos, botones y resaltados.' },
        { key: 'journalFont', label: 'Tipografía del diario', values: 'sans | mono', effect: 'Sora (principal) o Source Code Pro (secundaria) en el editor y vista previa.' },
        { key: 'sectionSeparator', label: 'Separador horario', values: '1 a 120 caracteres', effect: 'Texto que acompaña a la hora HH:mm en nuevas secciones.' },
        { key: 'analyticsDashboard', label: 'Diseño de Analítica', values: 'Lista de tarjetas', effect: 'Posición, tamaño (1×1..6×6) y filtro global.' },
        { key: 'habitsSortMode', label: 'Orden de Hábitos', values: 'cobertura | manual', effect: 'Recuerda cómo prefieres ordenar tus hábitos.' },
        { key: 'statesSortMode', label: 'Orden de Estados', values: 'cobertura | media | manual', effect: 'Recuerda cómo prefieres ordenar tus estados.' },
        { key: 'goalsSortMode', label: 'Orden de Metas', values: 'avance | fecha | manual', effect: 'Recuerda cómo prefieres ordenar tus metas.' },
      ],
    },
  },
  en: {
    heroEyebrow: 'CADENZE · USER MANUAL · BETA v0.1',
    heroTitle: 'How CADENZE works, step by step',
    heroSubtitle:
      'A clear guide to the whole system: how your files live on your computer, what each screen does using the real cards, how every number is calculated, and which shortcuts save you time.',
    indexLabel: 'INDEX',
    searchPlaceholder: 'Search the manual...',
    emptySearch: 'No matching sections.',
    toggleIndexTooltip: 'Show or hide the manual index',
    groups: [
      {
        id: 'system',
        title: '1. Complete system',
        sections: [
          {
            id: 'system-overview',
            groupId: 'system',
            title: 'What it is and how it works',
            badge: 'Core',
            summary: 'The idea behind CADENZE and why everything stays on your computer with no cloud required.',
            keywords: ['system', 'philosophy', 'local', 'offline', 'vault', 'privacy', 'architecture'],
          },
          {
            id: 'system-vault',
            groupId: 'system',
            title: 'How your vault is stored',
            badge: 'Data',
            summary: 'Exact folders and files created inside your vault for daily journals and monthly logs.',
            keywords: ['vault', 'folders', 'files', 'journals', 'json', 'markdown', 'config'],
          },
          {
            id: 'system-rules',
            groupId: 'system',
            title: 'Safety & calculation rules',
            badge: 'Rules',
            summary: 'Crash-safe saving, future-date limits, and why skipping a day differs from logging zero.',
            keywords: ['rules', 'safety', 'save', 'zero', 'omit', 'future', 'protection', '2mb'],
          },
        ],
      },
      {
        id: 'pages',
        title: '2. Pages & components',
        sections: [
          {
            id: 'page-dashboard',
            groupId: 'pages',
            title: 'Journal',
            badge: '⌘1',
            summary: 'Your daily writing space with timestamped blocks, collapsible sidebars and daily pulse rings.',
            keywords: ['journal', 'writing', 'blocks', 'separator', 'time', 'rings', 'pulse', 'export', 'zip'],
          },
          {
            id: 'page-habits',
            groupId: 'pages',
            title: 'Habits',
            badge: '⌘2',
            summary: 'Yes/no and counter habits, streaks, adherence, filters, sorting and safe hold-to-delete.',
            keywords: ['habits', 'counter', 'toggle', 'streak', 'flame', 'coverage', 'adherence', 'delete', 'archive'],
          },
          {
            id: 'page-states',
            groupId: 'pages',
            title: 'States',
            badge: '⌘3',
            summary: 'Full-width cards with vertical bar slider, embedded trend chart and real omission vs zero.',
            keywords: ['states', 'mood', 'energy', 'slider', 'chart', 'omit', 'zero', 'decimals', 'average'],
          },
          {
            id: 'page-goals',
            groupId: 'pages',
            title: 'Goals',
            badge: '⌘4',
            summary: 'Deadline-driven goals in List or Board view, 4 statuses and 3 progress calculation engines.',
            keywords: ['goals', 'list', 'board', 'draft', 'active', 'completed', 'abandoned', 'milestones'],
          },
          {
            id: 'page-analytics',
            groupId: 'pages',
            title: 'Analytics & Graph',
            badge: '⌘5',
            summary: 'Flexible 6-column grid with resizable cards and an interactive relationship map.',
            keywords: ['analytics', 'overview', 'graph', 'grid', 'relationships', 'heatmap', 'tags', 'range'],
          },
          {
            id: 'page-settings',
            groupId: 'pages',
            title: 'Settings & Profile',
            badge: '⌘,',
            summary: 'Name, accent color, language, journal font, section separator and vault folder relocation.',
            keywords: ['settings', 'profile', 'color', 'accent', 'language', 'font', 'sora', 'separator', 'folder'],
          },
        ],
      },
      {
        id: 'commands',
        title: '3. Commands & settings',
        sections: [
          {
            id: 'commands-palette',
            groupId: 'commands',
            title: 'Command palette',
            badge: '⌘K',
            summary: 'Search screens, quick actions and journal entries without lifting your hands from the keyboard.',
            keywords: ['commands', 'palette', 'search', 'actions', 'keyboard'],
          },
          {
            id: 'commands-shortcuts',
            groupId: 'commands',
            title: 'Keyboard shortcuts',
            badge: '⌘/',
            summary: 'Every global shortcut organized by navigation, journal and system.',
            keywords: ['shortcuts', 'keyboard', 'hotkeys', 'navigation', 'esc'],
          },
          {
            id: 'commands-settings-ref',
            groupId: 'commands',
            title: 'Controls & config reference',
            badge: 'Config',
            summary: 'What each topbar button does and every key persisted inside config.json.',
            keywords: ['controls', 'topbar', 'config', 'json', 'preferences', 'reference'],
          },
        ],
      },
    ],
    system: {
      overviewCards: [
        {
          title: 'Everything connected in one place',
          body: 'CADENZE brings together your written journal, habit and state tracking, and goal progress. Writing notes alongside your numbers helps you see why a day went well or why a habit slipped.',
        },
        {
          title: 'Your data stays on your computer',
          body: 'No account and no internet required. Everything lives in the folder you pick as your vault, so you can back it up or read your journals in any plain-text editor.',
        },
        {
          title: 'Instant live preferences',
          body: 'Switching language (ES/EN), accent color or journal font applies right away and persists automatically for the next launch.',
        },
        {
          title: 'Checked before saving',
          body: 'Whenever CADENZE reads or writes settings or log files, it verifies the data shape to prevent broken files or invalid values.',
        },
      ],
      overviewFlow: [
        'Local folder (.md & .json)',
        'Safe disk reads & writes',
        'Validated internal bridge',
        'Screens you interact with',
      ],
      overviewXai: {
        title: 'Why it is built this way',
        points: [
          'If you ever stop using CADENZE, your journals remain ordinary Markdown files you can open anywhere.',
          'Splitting logs into small monthly files keeps loading fast even after years of tracking.',
          'With no external servers, your private reflections and metrics never leave your machine.',
        ],
      },
      vaultTitle: 'What is inside your vault',
      vaultEntries: [
        {
          path: 'journals/YYYY/MM/YYYY-MM-DD.md',
          role: 'Plain Markdown journals',
          detail: 'One file per day grouped by year and month. Each section starts with a timestamp and your chosen separator.',
        },
        {
          path: '.cadenze/config.json',
          role: 'Personal preferences',
          detail: 'Stores your name, language, accent color, journal font, separator, sort order and Analytics layout.',
        },
        {
          path: '.cadenze/habits.json',
          role: 'Habits list',
          detail: 'Stores name, type (yes/no or counter), recurrence, target and whether a habit is archived.',
        },
        {
          path: '.cadenze/habit-logs/YYYY-MM.json',
          role: 'Monthly habit logs',
          detail: 'Holds daily completions for the month along with streak and adherence summaries.',
        },
        {
          path: '.cadenze/states.json',
          role: 'States list',
          detail: 'Defines each metric scale with minimum, maximum, unit and decimal places.',
        },
        {
          path: '.cadenze/state-logs/YYYY-MM.json',
          role: 'Monthly state logs',
          detail: 'Records daily numbers or an empty omission whenever you skip a day.',
        },
        {
          path: '.cadenze/goals.json',
          role: 'Goals & milestones',
          detail: 'Tracks status, start date, deadline, milestone items and linked habits or states.',
        },
        {
          path: '.cadenze/journal-index/YYYY-MM.json',
          role: 'Journal search index',
          detail: 'Keeps titles, #tags and timestamps ready so search returns instant results.',
        },
      ],
      rulesTitle: 'Rules that keep your data safe',
      rules: [
        {
          title: 'Two-step saving',
          body: 'Changes are written to a temporary file first and replace the original only once complete, keeping your previous file intact if the app closes unexpectedly.',
        },
        {
          title: 'Restricted to your vault',
          body: 'Every path is checked before opening to guarantee CADENZE never reads or writes outside the folder you authorized.',
        },
        {
          title: 'Autosave after 5 seconds idle',
          body: 'The journal editor waits 5 seconds after you stop typing before writing to disk (up to 2 MB per daily file).',
        },
        {
          title: 'No future-date logging',
          body: 'Habits and states cannot be logged past today, keeping streaks and averages grounded in days that have already happened.',
        },
        {
          title: 'Past journals protected',
          body: 'Older entries open in read-only mode. To fix something, you explicitly unlock editing for that session.',
        },
        {
          title: 'Omitted is not zero',
          body: 'For States, skipping a day means no data was recorded and excludes it from averages. Logging 0 counts as a real measured value.',
        },
      ],
    },
    pages: {
      dashboard: {
        route: '/dashboard',
        intro:
          'The Journal is your daily home base: writing canvas in the center, date tree on the left, and today’s habits, states and goals on the right.',
        bullets: [
          {
            title: 'Block-based writing',
            body: 'Click any block to edit raw Markdown. When you click away, it renders cleanly for comfortable reading.',
          },
          {
            title: 'Timestamped sections',
            body: 'Use "+ Section" or ⌘⇧N to insert the current time with your active separator so every note carries clear context.',
          },
          {
            title: 'Collapsible & resizable panels',
            body: 'Toggle the journal tree with ⌘B and the right panel with ⌘I. You can also drag the right panel’s left edge to widen it.',
          },
          {
            title: 'Search & export',
            body: 'Search by heading, #tag or free text from the left sidebar, and export a single day (.md) or a range (.zip).',
          },
        ],
        xai: {
          title: 'How the Journal decides and saves',
          points: [
            'Why is text above the first timestamp removed? Keeping every note inside a timed section ensures reliable parsing and clean blocks.',
            'When is it saved? Five seconds after you pause typing; the "Saved" badge confirms the file is safely on disk.',
            'Why are external images blocked? To keep the app private, fast and completely offline.',
            'Why are past days locked? To prevent accidental edits to your history unless you explicitly unlock them.',
          ],
        },
        demoTitle: 'Sample block & Daily Pulse',
        demoCaption: 'This sample block reflects your active journal font and separator from Settings. The rings match the right-side panel.',
        sampleHeading: 'Afternoon wrap-up',
        sampleBody: 'Finished reviewing the beta documentation and checked which habits stayed most consistent this week.',
        sampleTags: '#journal #clarity #focus',
        badges: { saved: 'Saved', readonly: 'Read-only', unlocked: 'Unlocked' },
        ringLabels: { habits: 'Habits', states: 'States', goals: 'Goals' },
      },
      habits: {
        route: '/habits',
        intro:
          'Habits brings your daily routines together with a collective summary at the top and a 2-column card grid below. Use the header to filter by type (All, Boolean, Discrete or Archived), sort, pick a heatmap range and select the active date.',
        bullets: [
          {
            title: 'Two tracking styles',
            body: 'Boolean habits use a simple switch. Counter habits use an animated number you can step or click to type directly.',
          },
          {
            title: 'Everything on each card',
            body: 'Each card combines the daily control, a mini heatmap (week, month or year), compliance %, current streak and, for counters, average (Ø), min (↓) and max (↑).',
          },
          {
            title: 'Automatic & manual sorting',
            body: 'Sort by highest or lowest coverage, or drag cards to store your custom order.',
          },
          {
            title: 'Archive or hold to delete',
            body: 'Archive paused habits to keep history. Permanent deletion uses a hold-to-confirm button so nothing gets wiped by mistake.',
          },
        ],
        xai: {
          title: 'How Habit numbers are calculated',
          points: [
            'Compliance % measures how many days in the active period met your target based on recurrence (daily, weekly or monthly).',
            'For counter habits, an unlogged day counts as 0 for average, min and max so missed days accurately affect your average.',
            'The animated streak flame lights up when the habit is completed on the selected date with at least a 1-day streak.',
            'Holding the delete button confirms only once the red bar fills completely; releasing early cancels safely.',
          ],
        },
        demoTitle: 'Real Habit cards (try them)',
        demoCaption: 'These are the exact cards from /habits. Toggle the switch, step the counter or test hold-to-delete — none of it touches your vault.',
        booleanHabitName: 'Read 20 minutes',
        discreteHabitName: 'Water glasses',
        discreteUnit: 'glasses',
        holdLabel: 'Hold to delete',
        holdingLabel: 'Confirming...',
        holdConfirmed: 'Deletion confirmed (demo only).',
      },
      states: {
        route: '/states',
        intro:
          'Unlike Habits, every State uses a full-width card: on the left you have today’s value, the vertical bar slider and three summary stats (average, min and max); on the right sits the period evolution chart. The header counts active states, today’s logged count and archived items.',
        bullets: [
          {
            title: 'Bar slider & decimals',
            body: 'Drag or click the vertical bars to set a value within your scale. Configure 0 to 4 decimals and an optional unit.',
          },
          {
            title: 'Built-in evolution chart',
            body: 'Shows your trend for the active period (week, month or year) and lets you click a day to jump straight to it.',
          },
          {
            title: 'Skip without skewing averages',
            body: 'When you have no measurement for a day, omit it. The card displays a subtle striped pattern to show it was skipped on purpose.',
          },
          {
            title: 'Flexible sorting',
            body: 'Sort by coverage, average, or drag cards into your own manual order.',
          },
        ],
        xai: {
          title: 'Why omitting differs from logging 0',
          points: [
            'Suppose you log 8 on Monday, 6 on Tuesday and skip Wednesday.',
            'If Wednesday is omitted, CADENZE computes (8 + 6) ÷ 2 = 7.0 and the chart breaks over the gap.',
            'If you log 0 on Wednesday, CADENZE treats zero as real and computes (8 + 6 + 0) ÷ 3 = 4.7.',
            'The same rule applies to min and max: skipped days never pull the minimum down to zero.',
          ],
        },
        demoTitle: 'Real State card (try it)',
        demoCaption: 'Use the quick buttons or drag the slider to watch the real card update its average, striped omission pattern and chart.',
        stateName: 'Energy level',
        omitBtn: 'Omit day',
        setZeroBtn: 'Log 0',
        restoreBtn: 'Set 7.5',
        comparisonTitle: 'Quick calculation example',
        omitMath: 'With omitted day → (8 + 6) ÷ 2 = 7.0',
        zeroMath: 'With value 0 → (8 + 6 + 0) ÷ 3 = 4.7',
      },
      goals: {
        route: '/goals',
        intro:
          'Goals organizes deadline-driven objectives with a collective summary at the top. Switch between a 2-column List (with status filter) and a 4-column Board (Draft, Active, Completed and Abandoned).',
        bullets: [
          {
            title: 'Three calculation engines',
            body: 'Milestones (manual checklist), Habit accumulation (segmented mini-bars) or State tracking (continuous progress bar).',
          },
          {
            title: 'Clear deadline countdown',
            body: 'Every card displays a live progress ring plus days remaining until the deadline (or days overdue).',
          },
          {
            title: 'Four distinct visual states',
            body: 'Striped pattern for Draft, standard card for Active, accent border for Completed and white ring for Abandoned.',
          },
          {
            title: 'Drag across columns',
            body: 'On the Board view, drag any card into another column to transition its status immediately.',
          },
        ],
        xai: {
          title: 'How Goal progress & status work',
          points: [
            'Milestone goals divide completed steps by total steps (e.g., 2 of 3 = 67%).',
            'Habit goals count completions from start date to today divided by your target.',
            'State goals compare the real period average (skipping omitted days) against your target value.',
            'An active goal reaching 100% automatically moves to Completed; unchecking a step below 100% reopens it as Active.',
          ],
        },
        demoTitle: 'Real Goal cards (try them)',
        demoCaption: 'Switch between List and Board view. Expand the milestone goal to check items and watch the ring update and auto-complete at 100%.',
        viewTabs: { list: 'List', board: 'Board' },
        statesLegendTitle: 'How to recognize each status at a glance',
        states: [
          { id: 'DRAFT', label: 'Draft', desc: 'Striped background. Preparation stage; not counted as active.' },
          { id: 'ACTIVE', label: 'Active', desc: 'Standard card. In progress with countdown.' },
          { id: 'COMPLETED', label: 'Completed', desc: 'Accent border. Reached 100%.' },
          { id: 'ABANDONED', label: 'Abandoned', desc: 'White ring. Stopped intentionally while keeping history.' },
        ],
        sampleGoals: {
          milestoneTitle: 'Prepare beta release',
          milestoneDesc: 'Final checks before sharing the first build for real testing.',
          milestones: ['Review manual copy', 'Verify zip export', 'Test on clean folder'],
          habitTitle: 'Reading consistency',
          habitDesc: 'Reach 12 reading sessions this month.',
          habitEntity: 'Read 20 minutes',
          stateTitle: 'Raise energy level',
          stateDesc: 'Maintain a real average of at least 7.5 points.',
          stateEntity: 'Energy level',
          abandonedTitle: 'Paused writing challenge',
          abandonedDesc: 'Stopped to focus on higher-priority goals this quarter.',
        },
      },
      analytics: {
        route: '/analytics',
        intro:
          'Analytics gives you the big picture with two topbar tabs: Overview and Graph. Overview arranges cards on a 6-column grid; Graph maps how your habits, states, goals and notes connect.',
        bullets: [
          {
            title: 'Free 6-column grid',
            body: 'Add cards with "+ Widget", drag them freely leaving empty space, and resize them across any size from 1×1 up to 6×6.',
          },
          {
            title: 'Global or per-card range',
            body: 'Change the date range for the whole dashboard at once, or switch to "Custom" so each card keeps its own range.',
          },
          {
            title: 'Honest charts',
            body: 'Heatmaps show daily consistency and state curves leave gaps where a day was omitted.',
          },
          {
            title: 'Interactive relationship graph',
            body: 'Zoom and pan the canvas to see which habits drive which goals and which tags link journal entries.',
          },
        ],
        xai: {
          title: 'Where Analytics charts & graph lines come from',
          points: [
            'When a global range like "30d" is selected, it overrides cards on the overview. Selecting "Custom" lets each card use its own saved range.',
            'Cards resize from the right edge (width only), bottom edge (height only) or bottom-right corner (both).',
            'In the Graph, Goal-to-Habit/State lines come from explicit links inside your goal; Note lines come from shared #tags or cross-references.',
          ],
        },
        demoTitle: '6×6 grid layout & Graph legend',
        demoCaption: 'Overview of column distribution and resize edges inside the Overview tab of /analytics.',
        gridLegend: '6-column grid · sizes from 1×1 up to 6×6',
        resizeModes: [
          { title: 'Right edge', body: 'Changes width only in columns (1 to 6).' },
          { title: 'Bottom edge', body: 'Changes height only in rows (1 to 6).' },
          { title: 'Bottom-right corner', body: 'Changes width and height together.' },
        ],
        graphLegendTitle: 'What each Graph node represents',
        graphLegend: [
          { title: 'Habit', body: 'Connects to linked goals and journal mentions.' },
          { title: 'State', body: 'Links to goals driven by its rolling average.' },
          { title: 'Goal', body: 'Acts as the hub connecting milestones, habits and states.' },
          { title: 'Note or #tag', body: 'Connects journal entries sharing themes.' },
        ],
      },
      settings: {
        route: '/settings',
        intro:
          'Settings gathers every preference into four clear cards: profile and vault folder, appearance and language, journal typography and separator, and quick access to shortcuts.',
        bullets: [
          {
            title: 'Profile & vault folder',
            body: 'Edit your display name or relocate your vault folder with an explicit confirmation step before reloading.',
          },
          {
            title: 'Accent color & language',
            body: 'Pick a preset or any hex color, and switch between Spanish and English immediately.',
          },
          {
            title: 'Journal font & separator',
            body: 'Choose Sora (primary) or Source Code Pro (secondary) for writing/reading your journal and customize the HH:mm separator.',
          },
          {
            title: 'Quick profile menu',
            body: 'Clicking your avatar at the bottom-left lets you tweak accent, toggle ES ↔ EN, and open Settings, Shortcuts or this Manual.',
          },
        ],
        xai: {
          title: 'What happens when you save a setting',
          points: [
            'Most changes (color, language, font, separator) apply immediately and are persisted in .cadenze/config.json.',
            'Changing the separator affects new sections going forward; older journal entries are never rewritten.',
            'Relocating your vault asks for confirmation after picking a folder so you cannot switch by mistake.',
          ],
        },
        demoTitle: 'Reusable floating-label input',
        demoCaption: 'The same input used across Settings, Habits, States, Goals and Analytics.',
        inputLabel: 'Sample separator',
        inputHint: 'Preview:',
        openSettingsBtn: 'Open Settings',
      },
    },
    commands: {
      intro:
        'You can navigate CADENZE rapidly without always reaching for the mouse. The command palette and global shortcuts let you jump to any view or toggle panels in a second.',
      paletteBullets: [
        { title: 'One search box', body: 'Find views, quick actions and matching journal entries by heading, #tag or text.' },
        { title: 'Keyboard driven', body: 'Move with ↑ / ↓, press Enter to run and Escape to close.' },
        { title: 'Context aware', body: 'Vault-dependent views and actions appear only while a vault is open.' },
      ],
      openPaletteBtn: 'Open palette',
      openShortcutsBtn: 'Open shortcuts guide',
      controlsTitle: 'What each fixed window control does',
      controls: [
        { title: 'Left sidebar button (⌘B)', body: 'Shown in Journal and Manual. Collapses or expands the left sidebar.' },
        { title: 'Center search bar (⌘K)', body: 'Opens the command palette and searches your journals.' },
        { title: 'ES / EN button', body: 'Switches language immediately and saves your choice.' },
        { title: 'Keyboard icon (⌘/)', body: 'Opens the shortcut guide that highlights keys as you press them.' },
        { title: 'Right panel button (⌘I)', body: 'Shown in Journal. Toggles the daily habits, states and goals inspector.' },
        { title: 'Left icon rail (⌘1..⌘5)', body: 'Direct links to Journal, Habits, States, Goals and Analytics.' },
        { title: 'Bottom-left avatar', body: 'Opens the quick popover with accent swatches, ES/EN toggle and Settings/Shortcuts/Manual icons.' },
      ],
      settingsTableTitle: 'Values stored in .cadenze/config.json',
      settingsTableHeaders: {
        key: 'Field',
        setting: 'Preference',
        values: 'Allowed values',
        effect: 'What it changes',
      },
      settingsRows: [
        { key: 'username', label: 'Username', values: '1 to 64 chars', effect: 'Display name in profile and avatar.' },
        { key: 'language', label: 'Language', values: 'es | en', effect: 'Active language for the entire UI.' },
        { key: 'accentColor', label: 'Accent color', values: 'Hex #RRGGBB', effect: 'Primary color for active borders, buttons and highlights.' },
        { key: 'journalFont', label: 'Journal font', values: 'sans | mono', effect: 'Sora (primary) or Source Code Pro (secondary) in editor and preview.' },
        { key: 'sectionSeparator', label: 'Section separator', values: '1 to 120 chars', effect: 'Text placed after HH:mm on new sections.' },
        { key: 'analyticsDashboard', label: 'Analytics layout', values: 'Widget list', effect: 'Positions, sizes (1×1..6×6) and global filter.' },
        { key: 'habitsSortMode', label: 'Habits sort', values: 'coverage | custom', effect: 'Remembers how you order habits.' },
        { key: 'statesSortMode', label: 'States sort', values: 'coverage | average | custom', effect: 'Remembers how you order states.' },
        { key: 'goalsSortMode', label: 'Goals sort', values: 'progress | deadline | custom', effect: 'Remembers how you order goals.' },
      ],
    },
  },
};
