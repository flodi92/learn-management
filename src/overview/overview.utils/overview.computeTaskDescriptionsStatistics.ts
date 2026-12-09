import { groupBy } from 'lodash';
import { TaskDescription, TimedResult } from '../../model';
import {
  OverviewExamination,
  OverviewTaskDescriptionStatisticsItem,
} from '../overview.model';
import {
  TaskDescriptionStatisticsTuple,
  TaskDescriptionStatisticsTuples,
} from './overview.computeStatistics.model';
import { computeStatisticsFromResults } from '../../learnScheduler2/computeStatisticsFromResults';

export const computeTaskDescriptionsStatistics = <TD extends TaskDescription>(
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

  const resultsOfId = groupBy(results, (result) => result.id);

  return Object.entries(resultsOfId).map(([id, results]) => {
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
            developmentResult: result,
          }) satisfies OverviewExamination,
      );

    return [
      id,
      idTaskDescriptionMapping[id],
      {
        id,
        label: getLabelFromId(id),
        mastery: statistics.mastery,
        lastRepetitionBefore:
          statistics.lastRepetition === undefined
            ? Infinity
            : timestamp - statistics.lastRepetition,
        numberOfRepetitions: statistics.numberOfRepetitions,
        learningState: statistics.learningState,
        lastMastery: statistics.lastMastery,
        lastCorrectness: statistics.lastCorrectness,
        examinations,
      },
    ] satisfies TaskDescriptionStatisticsTuple<
      TD,
      OverviewTaskDescriptionStatisticsItem
    >;
  });
};
