import { Injectable } from '@angular/core';
import type {
  AnalyticsOverviewRequest,
  AnalyticsOverviewResult,
  RelationshipGraphResult,
} from '@cadenze/shared';
import type { AnalyticsGateway } from './analytics.gateway';
import { requireIpcNamespace } from './ipc-bridge.helper';

@Injectable()
export class DesktopIpcAnalyticsGateway implements AnalyticsGateway {
  private get analytics() {
    return requireIpcNamespace('analytics', 'Analítica');
  }

  getOverview(payload?: AnalyticsOverviewRequest): Promise<AnalyticsOverviewResult> {
    return this.analytics.getOverview(payload);
  }

  getGraph(): Promise<RelationshipGraphResult> {
    return this.analytics.getGraph();
  }
}
