import { OverviewStatistics } from '../../../overview/overview.model';
import { learningStateColors } from '../console.constants';

export const getStatisticsColor = (
  statistics: OverviewStatistics,
): ((text: string) => string) => learningStateColors[statistics.learningState];
