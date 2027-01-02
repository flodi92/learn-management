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
import { getResultsOfTaskDescriptions } from '../../learnScheduler/schedulingRules/schedulingRules.compilations';
import { TaskDescriptionWithChildren } from '../../learnScheduler/learnScheduler.model';
import { predictLearnedTimestamps } from '../../prediction/predictLearnedTimestamps';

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

  const { learnedTimestamps } = predictLearnedTimestamps(
    Object.values(idTaskDescriptionMapping),
    results,
    timestamp,
  );

  return Object.entries(idTaskDescriptionMapping).map(
    ([id, taskDescription]) => {
      const results = resultsOfId[id] ?? [];
      const { lastRepetition, ...statistics } = computeStatisticsFromResults(
        taskDescription,
        results,
        timestamp,
      );
      const learnedTimestamp = learnedTimestamps[id];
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
            lastRepetition === undefined
              ? Infinity
              : timestamp - lastRepetition,
          examinations,
          isIntroduction: taskDescription.isIntroduction,
          learnedIn:
            learnedTimestamp > timestamp
              ? learnedTimestamp - timestamp
              : undefined,
          ...statistics,
        },
      ] satisfies TaskDescriptionStatisticsTuple<
        TD,
        OverviewTaskDescriptionStatisticsItem
      >;
    },
  );
};
