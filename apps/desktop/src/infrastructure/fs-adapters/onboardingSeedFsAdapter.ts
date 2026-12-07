import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import {
  HabitDefinitionSchema,
  StateDefinitionSchema,
  type UserConfig,
} from '@cadenze/shared';
import type { OnboardingSeedPort } from '../../application/ports';
import { resolveSafeVaultPath } from '../../domain/shared/vaultPathGuard';
import { atomicWriteFile } from './atomicWrite';

function formatDateParts(date: Date): {
  year: string;
  month: string;
  day: string;
  time: string;
} {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');

  return { year, month, day, time: `${hours}:${minutes}` };
}

function buildWelcomeMarkdown(config: UserConfig, time: string): string {
  const header = `${time} ${config.sectionSeparator}`;

  if (config.language === 'en') {
    return [
      header,
      `# Welcome to CADENZE, ${config.username}`,
      '',
      'This is your local Markdown + JSON vault. Everything lives inside this folder on your device.',
      '',
      '- Edit or delete this welcome note whenever you want.',
      '- Check out your starter habit and starter state — they are also fully editable or removable.',
      '- Customize your language, accent color and section separator from **Settings**.',
      '',
      '#welcome #cadenze',
      '',
    ].join('\n');
  }

  return [
    header,
    `# Bienvenido a CADENZE, ${config.username}`,
    '',
    'Esta es tu bóveda local en Markdown + JSON. Todos tus datos viven únicamente en esta carpeta.',
    '',
    '- Puedes editar o borrar esta nota de bienvenida cuando quieras.',
    '- También hemos creado un hábito y un estado de ejemplo totalmente editables o borrables.',
    '- Personaliza tu idioma, color de acento y separador de secciones desde **Ajustes**.',
    '',
    '#bienvenida #cadenze',
    '',
  ].join('\n');
}

export class OnboardingSeedFsAdapter implements OnboardingSeedPort {
  async seedInitialData(
    vaultRoot: string,
    config: UserConfig,
    now: Date = new Date(),
  ): Promise<void> {
    const { year, month, day, time } = formatDateParts(now);
    const journalRelPath = `journals/${year}/${month}/${year}-${month}-${day}.md`;
    const habitsRelPath = '.cadenze/habits.json';
    const statesRelPath = '.cadenze/states.json';
    const goalsRelPath = '.cadenze/goals.json';

    if (!existsSync(resolveSafeVaultPath(vaultRoot, journalRelPath))) {
      await atomicWriteFile(vaultRoot, journalRelPath, buildWelcomeMarkdown(config, time));
    }

    if (!existsSync(resolveSafeVaultPath(vaultRoot, habitsRelPath))) {
      const sampleHabit = HabitDefinitionSchema.parse({
        id: randomUUID(),
        name: config.language === 'en' ? 'Morning reflection (example)' : 'Reflexión matinal (ejemplo)',
        modality: 'BOOLEAN',
        recurrence: 'DAILY',
        targetThreshold: 1,
        archived: false,
        createdAt: now.toISOString(),
      });
      await atomicWriteFile(vaultRoot, habitsRelPath, `${JSON.stringify([sampleHabit], null, 2)}\n`);
    }

    if (!existsSync(resolveSafeVaultPath(vaultRoot, statesRelPath))) {
      const sampleState = StateDefinitionSchema.parse({
        id: randomUUID(),
        name: config.language === 'en' ? 'Energy (example)' : 'Energía (ejemplo)',
        minScale: 1,
        maxScale: 10,
        unit: '/10',
        archived: false,
        createdAt: now.toISOString(),
      });
      await atomicWriteFile(vaultRoot, statesRelPath, `${JSON.stringify([sampleState], null, 2)}\n`);
    }

    if (!existsSync(resolveSafeVaultPath(vaultRoot, goalsRelPath))) {
      await atomicWriteFile(vaultRoot, goalsRelPath, '[]\n');
    }
  }
}
