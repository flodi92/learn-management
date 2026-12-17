import { TaskDescription, TimedResult } from '../model';
import { computeStatisticsFromResults } from './computeStatisticsFromResults';
import { getResultsOfTaskDescriptions } from './getMasteryAndHalftime.getResultsOfTaskDescriptions';
import { TaskDescriptionWithStatistics } from '../model';
import { convertToMap } from './learnScheduler.utils';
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
  const taskDescriptionsWithChildrenMap =
    getTaskDescriptionsWithChildren(taskDescriptions);

  const resultsOfTaskDescriptions = getResultsOfTaskDescriptions(
    results,
    taskDescriptionsWithChildrenMap,
  );

  const taskDescriptionWithIds = convertToMap(taskDescriptions);

  const statistics: TaskDescriptionWithStatistics[] = Object.entries(
    taskDescriptionsWithChildrenMap,
  ).map(([id, description]) => {
    const resultsOfId = resultsOfTaskDescriptions[id] ?? [];
    return {
      ...description,
      ...computeStatisticsFromResults(resultsOfId, timestamp),
    };
  });

  return prioritize(statistics, count).map(
    ({ id }) => taskDescriptionWithIds[id],
  );
};
