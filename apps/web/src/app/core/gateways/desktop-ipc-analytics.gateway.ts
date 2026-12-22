import { Injectable } from '@angular/core';
import type {
  AnalyticsOverviewRequest,
  AnalyticsOverviewResult,
  RelationshipGraphResult,
} from '@cadenze/shared';
import type { AnalyticsGateway } from './analytics.gateway';

@Injectable()
export class DesktopIpcAnalyticsGateway implements AnalyticsGateway {
  private ensureIpcReady(): void {
    if (window.cadenzeApi && !window.cadenzeApi.analytics) {
      throw new Error(
        'ELECTRON_RESTART_REQUIRED: Reinicia npm run dev para cargar los canales IPC de Analítica.',
      );
    }
  }

  async getOverview(payload?: AnalyticsOverviewRequest): Promise<AnalyticsOverviewResult> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.analytics) {
      return window.cadenzeApi.analytics.getOverview(payload);
    }
    const now = new Date();
    const month = payload?.month ?? now.toISOString().slice(0, 7);
    const year = payload?.year ?? Number(month.slice(0, 4));
    return {
      year,
      month,
      habits: [],
      states: [],
      goalsSummary: {
        total: 0,
        draft: 0,
        active: 0,
        completed: 0,
        abandoned: 0,
        averageActiveProgress: 0,
      },
    };
  }

  async getGraph(): Promise<RelationshipGraphResult> {
    this.ensureIpcReady();
    if (window.cadenzeApi?.analytics) {
      return window.cadenzeApi.analytics.getGraph();
    }
    return { nodes: [], edges: [] };
  }
}
