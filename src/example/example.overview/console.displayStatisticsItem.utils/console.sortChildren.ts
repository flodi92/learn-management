import { LearningState, learningStates } from '../../../model';
import {
  OverviewAggregatedStatisticsItem,
  OverviewStatistics,
} from '../../../overview/overview.model';
import { OverviewRecursiveUndeterminedStatistics } from '../../../overview/overview.utils/overview.computeStatistics.model';
import { isOverviewTaskDescriptionStatisticsItem } from './console.formatStatistics';

const learningStateShares = (
  statistics: OverviewAggregatedStatisticsItem,
): Record<LearningState, number> => {
  const sum = learningStates.reduce(
    (acc, state) => acc + (statistics[state] ?? 0),
    0,
  );
  return Object.fromEntries(
    learningStates.map((state) => [
      state,
      sum === 0 ? 0 : (statistics[state] ?? 0) / sum,
    ]),
  ) as Record<LearningState, number>;
};

const compareAggregatedStatistics = (
  a: OverviewAggregatedStatisticsItem,
  b: OverviewAggregatedStatisticsItem,
): number => {
  const sharesA = learningStateShares(a);
  const sharesB = learningStateShares(b);
  const learningShareA = sharesA.learning + sharesA.learningForRepeat;
  const learningShareB = sharesB.learning + sharesB.learningForRepeat;
  return (
    sharesB.learned - sharesA.learned ||
    learningShareB - learningShareA ||
    sharesA.notLearned - sharesB.notLearned
  );
};

const compareStatistics = (
  a: OverviewStatistics,
  b: OverviewStatistics,
): number => {
  if (
    isOverviewTaskDescriptionStatisticsItem(a) &&
    isOverviewTaskDescriptionStatisticsItem(b)
  ) {
    return b.mastery - a.mastery;
  }
  if (
    !isOverviewTaskDescriptionStatisticsItem(a) &&
    !isOverviewTaskDescriptionStatisticsItem(b)
  ) {
    return compareAggregatedStatistics(a, b);
  }
  return 0;
};

export const sortChildren = <
  Statistics extends OverviewStatistics,
  GroupType extends string,
>(
  entries: [
    string,
    OverviewRecursiveUndeterminedStatistics<Statistics, GroupType>,
  ][],
): [string, OverviewRecursiveUndeterminedStatistics<Statistics, GroupType>][] =>
  [...entries].sort(([, a], [, b]) =>
    compareStatistics(a.statistics, b.statistics),
  );
