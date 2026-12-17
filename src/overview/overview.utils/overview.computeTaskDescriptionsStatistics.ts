import { groupBy } from 'lodash';
import { TimedResult } from '../../model';
import {
  OverviewExamination,
  OverviewTaskDescriptionStatisticsItem,
} from '../overview.model';
import {
  TaskDescriptionStatisticsTuple,
  TaskDescriptionStatisticsTuples,
} from './overview.computeStatistics.model';
import { computeStatisticsFromResults } from '../../learnScheduler/computeStatisticsFromResults';
import { getResultsOfTaskDescriptions } from '../../learnScheduler/getMasteryAndHalftime.getResultsOfTaskDescriptions';
import { TaskDescriptionWithChildren } from '../../learnScheduler/learnScheduler.model';

export const computeTaskDescriptionsStatistics = <
  TD extends TaskDescriptionWithChildren,
>(
  idTaskDescriptionMapping: Record<string, TD>,
  results: TimedResult[],
  timestamp: number,
  getLabelFromId: (id: string) => string,
): TaskDescriptionStatisticsTuples<
  TD,
  OverviewTaskDescriptionStatisticsItem
> => {
  const getConfusedLabel = (id: string) =>
    idTaskDescriptionMapping[id] ? getLabelFromId(id) : id;

  const resultsOfId = getResultsOfTaskDescriptions(
    results,
    idTaskDescriptionMapping,
  );

  return Object.entries(idTaskDescriptionMapping).map(
    ([id, taskDescription]) => {
      const results = resultsOfId[id] ?? [];
      const statistics = computeStatisticsFromResults(results, timestamp);
      const examinations = results
        .sort((a, b) => b.timestamp - a.timestamp)
        .map(
          (result) =>
            ({
              examinedBefore: timestamp - result.timestamp,
              correctness: result.correctness,
              wasConfusedWith: (result.wasConfusedWith ?? []).map(
                getConfusedLabel,
              ),
              result,
            }) satisfies OverviewExamination,
        );

      return [
        id,
        taskDescription,
        {
          id,
          label: getLabelFromId(id),
          lastRepetitionBefore:
            statistics.lastRepetition === undefined
              ? Infinity
              : timestamp - statistics.lastRepetition,
          examinations,
          ...statistics,
        },
      ] satisfies TaskDescriptionStatisticsTuple<TD, object>;
    },
  );
};
