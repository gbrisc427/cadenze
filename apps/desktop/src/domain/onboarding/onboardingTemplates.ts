import {
  pad2,
  type HabitDefinition,
  type StateDefinition,
  type UserConfig,
} from '@cadenze/shared';

function formatTimeMarker(date: Date): string {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function buildWelcomeJournalMarkdown(config: UserConfig, now: Date): string {
  const time = formatTimeMarker(now);
  const header = `${time} ${config.sectionSeparator}`;

  if (config.language === 'en') {
    return `${header}
# Welcome to CADENZE, ${config.username}

Your local vault is ready. Every file lives inside this folder as plain Markdown (\`.md\`) and structured JSON (\`.cadenze/\`).

## First steps
- Write freely below or add new timestamped sections.
- Try editing or deleting the sample habit (**Daily Reading**) and sample state (**Energy**).
- Customize your accent color, language, and section separator in **Settings**.

#welcome #onboarding
`;
  }

  return `${header}
# Bienvenido a CADENZE, ${config.username}

Tu bóveda local está lista. Todos tus datos viven en esta carpeta en Markdown puro (\`.md\`) y JSON estructurado (\`.cadenze/\`).

## Primeros pasos
- Escribe libremente aquí o añade nuevas secciones con marca temporal.
- Prueba a editar o eliminar el hábito de ejemplo (**Lectura diaria**) y el estado de ejemplo (**Energía**).
- Personaliza tu color de acento, idioma y separador en **Ajustes**.

#bienvenida #onboarding
`;
}

export function buildStarterHabit(
  id: string,
  config: UserConfig,
  now: Date,
): HabitDefinition {
  return {
    id,
    name: config.language === 'en' ? 'Daily Reading' : 'Lectura diaria',
    modality: 'BOOLEAN',
    recurrence: 'DAILY',
    targetThreshold: 1,
    heatmapRange: 'WEEK',
    archived: false,
    createdAt: now.toISOString(),
  };
}

export function buildStarterState(
  id: string,
  config: UserConfig,
  now: Date,
): StateDefinition {
  return {
    id,
    name: config.language === 'en' ? 'Energy' : 'Energía',
    minScale: 0,
    maxScale: 10,
    decimalPlaces: 0,
    unit: 'pts',
    chartRange: 'MONTH',
    archived: false,
    createdAt: now.toISOString(),
  };
}
