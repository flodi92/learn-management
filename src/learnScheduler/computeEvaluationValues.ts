import { TimedResult } from '../model';
import { isNotUndefined } from '../utils';
import { computeStatisticsFromResults } from './computeStatisticsFromResults';
import { getResultsOfTaskDescriptions } from './getMasteryAndHalftime.getResultsOfTaskDescriptions';
import {
  EvaluationFunction,
  TaskDescriptionWithChildren,
} from './learnScheduler.model';
import { TaskDescriptionWithStatistics } from '../model';
import { convertToMap } from './learnScheduler.utils';
import { schedulingRules } from './schedulingRules';

const maximizeTowards1 = schedulingRules
  .map((rule) => rule.maximizeTowards1)
  .filter(isNotUndefined)
  .reduce(
    (acc, curr) => ({ ...acc, ...curr }),
    {} as Record<string, EvaluationFunction>,
  );

const keep0 = schedulingRules
  .map((rule) => rule.keep0)
  .filter(isNotUndefined)
  .reduce(
    (acc, curr) => ({ ...acc, ...curr }),
    {} as Record<string, EvaluationFunction>,
  );

interface ComputeEvaluationValuesProps {
  scheduled: TaskDescriptionWithChildren[];
  all: TaskDescriptionWithChildren[];
  timestamp: number;
  results: TimedResult[];
}

export interface EvaluationValues {
  maximizeTowards1: [string, number][];
  keep0: [string, number][];
}

export const computeEvaluationValues = ({
  scheduled,
  all,
  timestamp,
  results,
}: ComputeEvaluationValuesProps): EvaluationValues => {
  const resultsOfTaskDescriptions = getResultsOfTaskDescriptions(
    results,
    convertToMap(all),
  );

  const allStatitics: TaskDescriptionWithStatistics[] = all.map(
    (description) => {
      const resultsOfId = resultsOfTaskDescriptions[description.id] ?? [];
      return {
        ...description,
        ...computeStatisticsFromResults(resultsOfId, timestamp),
      };
    },
  );

  const allStatisticsMap = convertToMap(allStatitics);

  const scheduledStatistics = scheduled.map(
    (description) => allStatisticsMap[description.id],
  );

  return {
    maximizeTowards1: Object.entries(maximizeTowards1).map(([id, func]) => [
      id,
      func({ scheduled: scheduledStatistics, all: allStatitics }),
    ]),
    keep0: Object.entries(keep0).map(([id, func]) => [
      id,
      func({ scheduled: scheduledStatistics, all: allStatitics }),
    ]),
  };
};
