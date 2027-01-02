import { TaskDescription, TimedResult } from '../model';
import { computeStatisticsFromResults } from './computeStatisticsFromResults';
import { getResultsOfTaskDescriptions } from './schedulingRules/schedulingRules.compilations';
import { TaskDescriptionWithStatistics } from '../model';
import { convertToMap } from '../utils';
import { getTaskDescriptionsWithChildren } from './learnScheduler.utils/getTaskDescriptionsWithChildren';
import { prioritize } from './prioritize';

interface AssembleNextSessionProps<TD extends TaskDescription> {
  count: number;
  timestamp: number;
  taskDescriptions: TD[];
  results: TimedResult[];
}

export const assembleNextSession = <TD extends TaskDescription>({
  count,
  timestamp,
  taskDescriptions,
  results,
}: AssembleNextSessionProps<TD>): TD[] => {
  const taskDescriptionsMap = convertToMap(taskDescriptions);

  const allStatistics: TaskDescriptionWithStatistics[] =
    computeAllStatistics<TD>(taskDescriptions, results, timestamp);

  return prioritize(allStatistics, count).map(
    ({ id }) => taskDescriptionsMap[id],
  );
};

export const computeAllStatistics = <
  TD extends TaskDescription = TaskDescription,
>(
  taskDescriptions: TD[],
  results: TimedResult[],
  timestamp: number,
) => {
  const taskDescriptionsWithChildrenMap =
    getTaskDescriptionsWithChildren(taskDescriptions);

  const resultsOfTaskDescriptions = getResultsOfTaskDescriptions(
    results,
    taskDescriptionsWithChildrenMap,
  );

  const statistics: TaskDescriptionWithStatistics[] = Object.entries(
    taskDescriptionsWithChildrenMap,
  ).map(([id, description]) => {
    const resultsOfId = resultsOfTaskDescriptions[id] ?? [];
    return {
      ...description,
      ...computeStatisticsFromResults(description, resultsOfId, timestamp),
    };
  });
  return statistics;
};
