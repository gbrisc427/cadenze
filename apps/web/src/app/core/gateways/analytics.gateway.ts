import { InjectionToken } from '@angular/core';
import type {
  AnalyticsOverviewRequest,
  AnalyticsOverviewResult,
  RelationshipGraphResult,
} from '@cadenze/shared';

export interface AnalyticsGateway {
  getOverview(payload?: AnalyticsOverviewRequest): Promise<AnalyticsOverviewResult>;
  getGraph(): Promise<RelationshipGraphResult>;
}

export const ANALYTICS_GATEWAY = new InjectionToken<AnalyticsGateway>('ANALYTICS_GATEWAY');
