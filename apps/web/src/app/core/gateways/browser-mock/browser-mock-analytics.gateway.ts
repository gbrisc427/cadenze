import { Injectable } from '@angular/core';
import {
  formatLocalDateKey,
  type AnalyticsOverviewRequest,
  type AnalyticsOverviewResult,
  type RelationshipGraphResult,
} from '@cadenze/shared';
import type { AnalyticsGateway } from '../analytics.gateway';

@Injectable()
export class BrowserMockAnalyticsGateway implements AnalyticsGateway {
  async getOverview(payload?: AnalyticsOverviewRequest): Promise<AnalyticsOverviewResult> {
    const today = formatLocalDateKey(new Date());
    const month = payload?.month ?? today.slice(0, 7);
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
    return { nodes: [], edges: [] };
  }
}
