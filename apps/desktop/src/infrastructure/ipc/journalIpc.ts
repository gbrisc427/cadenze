import {
  IPC_CHANNELS,
  JournalAddSectionRequestSchema,
  JournalDateRequestSchema,
  JournalDeleteSectionRequestSchema,
  JournalExportMdRequestSchema,
  JournalExportZipRequestSchema,
  JournalSaveRequestSchema,
  JournalSearchRequestSchema,
} from '@cadenze/shared';
import { addJournalSection } from '../../application/use-cases/journal/addJournalSection';
import { deleteJournalDay } from '../../application/use-cases/journal/deleteJournalDay';
import { deleteJournalSection } from '../../application/use-cases/journal/deleteJournalSection';
import { exportJournalMd } from '../../application/use-cases/journal/exportJournalMd';
import { exportJournalZip } from '../../application/use-cases/journal/exportJournalZip';
import { getJournalDay } from '../../application/use-cases/journal/getJournalDay';
import { listJournalDates } from '../../application/use-cases/journal/listJournalDates';
import { listReferenceables } from '../../application/use-cases/journal/listReferenceables';
import { saveJournalDay } from '../../application/use-cases/journal/saveJournalDay';
import { searchJournal } from '../../application/use-cases/journal/searchJournal';
import type { DesktopPorts } from '../../compositionRoot';
import { registerIpcQuery, registerValidatedIpcHandler } from './ipcHelper';

export function registerJournalIpcHandlers(ports: DesktopPorts): void {
  registerValidatedIpcHandler(IPC_CHANNELS.JOURNAL_GET_DAY, JournalDateRequestSchema, (payload) =>
    getJournalDay(payload.date, ports.appStatePort, ports.journalStorage, ports.clock.now()),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.JOURNAL_SAVE_DAY, JournalSaveRequestSchema, (payload) =>
    saveJournalDay(payload, ports.appStatePort, ports.journalStorage, ports.clock.now()),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.JOURNAL_ADD_SECTION,
    JournalAddSectionRequestSchema,
    (payload) =>
      addJournalSection(
        payload,
        ports.appStatePort,
        ports.configPort,
        ports.journalStorage,
        ports.clock.now(),
      ),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.JOURNAL_DELETE_SECTION,
    JournalDeleteSectionRequestSchema,
    (payload) =>
      deleteJournalSection(payload, ports.appStatePort, ports.journalStorage, ports.clock.now()),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.JOURNAL_DELETE_DAY, JournalDateRequestSchema, (payload) =>
    deleteJournalDay(payload.date, ports.appStatePort, ports.journalStorage),
  );

  registerIpcQuery(IPC_CHANNELS.JOURNAL_LIST_DATES, () =>
    listJournalDates(ports.appStatePort, ports.journalStorage),
  );

  registerValidatedIpcHandler(IPC_CHANNELS.JOURNAL_SEARCH, JournalSearchRequestSchema, (payload) =>
    searchJournal(payload, ports.appStatePort, ports.journalStorage),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.JOURNAL_EXPORT_MD,
    JournalExportMdRequestSchema,
    (payload) =>
      exportJournalMd(
        payload,
        ports.appStatePort,
        ports.journalStorage,
        ports.dialogPort,
        ports.fileExportPort,
      ),
  );

  registerValidatedIpcHandler(
    IPC_CHANNELS.JOURNAL_EXPORT_ZIP,
    JournalExportZipRequestSchema,
    (payload) =>
      exportJournalZip(
        payload,
        ports.appStatePort,
        ports.journalStorage,
        ports.dialogPort,
        ports.fileExportPort,
        ports.zipArchiver,
        ports.clock.now(),
      ),
  );

  registerIpcQuery(IPC_CHANNELS.JOURNAL_LIST_REFERENCEABLES, () =>
    listReferenceables(ports.appStatePort, ports.habitRepo, ports.stateRepo, ports.goalRepo),
  );
}
