import { AnalyticsOverviewRequestSchema, IPC_CHANNELS } from '@cadenze/shared';
import { getAnalyticsOverview } from '../../application/use-cases/analytics/getAnalyticsOverview';
import { getRelationshipGraph } from '../../application/use-cases/analytics/getRelationshipGraph';
import type { DesktopPorts } from '../../compositionRoot';
import { registerIpcQuery, registerValidatedIpcHandler } from './ipcHelper';

export function registerAnalyticsIpcHandlers(ports: DesktopPorts): void {
  registerValidatedIpcHandler(
    IPC_CHANNELS.ANALYTICS_GET_OVERVIEW,
    AnalyticsOverviewRequestSchema,
    (payload) =>
      getAnalyticsOverview(
        payload,
        ports.appStatePort,
        ports.habitRepo,
        ports.stateRepo,
        ports.goalRepo,
        ports.clock.now(),
      ),
    { defaultPayload: {} },
  );

  registerIpcQuery(IPC_CHANNELS.ANALYTICS_GET_GRAPH, () =>
    getRelationshipGraph(
      ports.appStatePort,
      ports.habitRepo,
      ports.stateRepo,
      ports.goalRepo,
      ports.journalStorage,
    ),
  );
}
