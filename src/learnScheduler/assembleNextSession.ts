import { groupBy } from 'lodash';
import { TaskDescription, TimedResult } from '../model';
import { computeStatisticsFromResults } from './computeStatisticsFromResults';
import { convertToMap } from './learnScheduler.utils';
import { prioritize } from './prioritize';
import { TaskDescriptionWithStatistics } from './learnScheduler.model';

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
  const groupedResults = groupBy(results, (result) => result.id);

  const taskDescriptionWithIds = convertToMap(taskDescriptions);

  const statistics: TaskDescriptionWithStatistics[] = taskDescriptions.map(
    (description) => {
      const resultsOfId = groupedResults[description.id] ?? [];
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
