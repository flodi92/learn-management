import { TimedResult } from '../model';
import { computeStatisticsFromResults } from './computeStatisticsFromResults';
import {
  getResultsOfTaskDescriptions,
  keep0,
  maximizeTowards1,
} from './schedulingRules/schedulingRules.compilations';
import {
  EvaluationValues,
  TaskDescriptionWithChildren,
} from './learnScheduler.model';
import { TaskDescriptionWithStatistics } from '../model';
import { convertToMap } from '../utils';

interface ComputeEvaluationValuesProps {
  scheduled: TaskDescriptionWithChildren[];
  all: TaskDescriptionWithChildren[];
  timestamp: number;
  results: TimedResult[];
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
        ...computeStatisticsFromResults(description, resultsOfId, timestamp),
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
