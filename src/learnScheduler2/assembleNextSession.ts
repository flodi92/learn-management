import { groupBy } from 'lodash';
import { TaskDescription, TimedResult } from '../model';
import { getStatistics } from './getStatistics';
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
  const groupedResults = groupBy(results, (result) => result.id);

  const taskDescriptionWithIds = convertToMap(taskDescriptions);

  const statistics = taskDescriptions.map((description) => {
    const resultsOfId = groupedResults[description.id];
    return { ...description, ...getStatistics(resultsOfId, timestamp) };
  });

  return prioritize(statistics, count).map(
    ({ id }) => taskDescriptionWithIds[id],
  );
};
