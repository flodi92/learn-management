import { DevelopmentActions } from '../development/development.actions';
import { OverviewRecursiveStatistics } from './overview.model';

export interface OverviewDevelopment {
  actions: DevelopmentActions;
  reloadStatistics: () => OverviewRecursiveStatistics;
}
