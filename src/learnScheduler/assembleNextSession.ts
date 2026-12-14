import { TaskDescription, TimedResult } from '../model';
import { computeStatisticsFromResults } from './computeStatisticsFromResults';
import { getResultsOfTaskDescriptions } from './getMasteryAndHalftime.getResultsOfTaskDescriptions';
import { TaskDescriptionWithStatistics } from './learnScheduler.model';
import { convertToMap } from './learnScheduler.utils';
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
  const resultsOfTaskDescriptions = getResultsOfTaskDescriptions(
    results,
    convertToMap(taskDescriptions),
  );

  const taskDescriptionWithIds = convertToMap(taskDescriptions);

  const statistics: TaskDescriptionWithStatistics[] = taskDescriptions.map(
    (description) => {
      const resultsOfId = resultsOfTaskDescriptions[description.id] ?? [];
      return {
        ...description,
        ...computeStatisticsFromResults(resultsOfId, timestamp),
      };
    },
  );

  return prioritize(statistics, count).map(
    ({ id }) => taskDescriptionWithIds[id],
  );
};
