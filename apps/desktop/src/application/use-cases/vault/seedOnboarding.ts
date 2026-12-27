import { formatLocalDateKey, type UserConfig } from '@cadenze/shared';
import {
  buildStarterHabit,
  buildStarterState,
  buildWelcomeJournalMarkdown,
} from '../../../domain/onboarding/onboardingTemplates';
import { parseContinuousJournal } from '../../../domain/journal/continuousJournalParser';
import type {
  GoalRepositoryPort,
  HabitCatalogPort,
  IdGeneratorPort,
  JournalStoragePort,
  StateCatalogPort,
} from '../../ports';
import { buildIndexEntryFromSections } from '../journal/helpers';

export interface SeedOnboardingDeps {
  journalStorage: JournalStoragePort;
  habitCatalog: HabitCatalogPort;
  stateCatalog: StateCatalogPort;
  goalRepo: GoalRepositoryPort;
  idGenerator: IdGeneratorPort;
}

/**
 * Siembra los artefactos de onboarding en una bóveda nueva usando exclusivamente
 * los puertos de aplicación (y asegurando el indexado inmediato de la nota de bienvenida).
 */
export async function seedOnboarding(
  vaultRoot: string,
  config: UserConfig,
  deps: SeedOnboardingDeps,
  now: Date = new Date(),
): Promise<void> {
  const dateKey = formatLocalDateKey(now);
  const monthKey = dateKey.slice(0, 7);

  const existingDay = await deps.journalStorage.readRawDay(vaultRoot, dateKey);
  if (existingDay === null) {
    const markdown = buildWelcomeJournalMarkdown(config, now);
    await deps.journalStorage.writeRawDay(vaultRoot, dateKey, markdown);

    const parsed = parseContinuousJournal(markdown);
    const existingIndex = await deps.journalStorage.readMonthlyIndex(vaultRoot, monthKey);
    const indexEntry = buildIndexEntryFromSections(
      parsed.sections,
      now.toISOString(),
      deps.idGenerator,
    );
    await deps.journalStorage.writeMonthlyIndex(vaultRoot, {
      month: monthKey,
      days: {
        ...(existingIndex?.days ?? {}),
        [dateKey]: indexEntry,
      },
    });
  }

  const existingHabits = await deps.habitCatalog.readHabits(vaultRoot);
  if (existingHabits.length === 0) {
    await deps.habitCatalog.writeHabits(vaultRoot, [
      buildStarterHabit(deps.idGenerator.nextUuid(), config, now),
    ]);
  }

  const existingStates = await deps.stateCatalog.readStates(vaultRoot);
  if (existingStates.length === 0) {
    await deps.stateCatalog.writeStates(vaultRoot, [
      buildStarterState(deps.idGenerator.nextUuid(), config, now),
    ]);
  }

  const existingGoals = await deps.goalRepo.readGoals(vaultRoot);
  if (existingGoals.length === 0) {
    await deps.goalRepo.writeGoals(vaultRoot, []);
  }
}
