import { first } from 'lodash';
import {
  LearningState,
  TaskDescriptionStatisticsItem,
  TimedResult,
} from '../model';
import { convertTimestampToDay } from '../utils';
import {
  halfTimeDaysThresholdForLearned,
  notLearnedThreshold,
  repeatMasteryThreshold,
} from '../utils.constants';
import { getMasteryAndHalftime } from './getMasteryAndHalftime';
import { TaskDescriptionWithChildren } from './learnScheduler.model';

export const computeStatisticsFromResults = (
  description: TaskDescriptionWithChildren,
  results: TimedResult[],
  timestamp: number,
) => {
  results = [...results]
    .sort((a, b) => b.timestamp - a.timestamp)
    .filter((result) => result.timestamp <= timestamp);

  const getMasteryTimestamp = (referenceTimestamp: number) =>
    getMasteryAndHalftime(
      results.map(({ timestamp, correctness }) => ({
        beforeDays: convertTimestampToDay(referenceTimestamp - timestamp),
        correctness,
      })),
    );

  const { mastery, halfTimeDays, ...otherStatistics } =
    getMasteryTimestamp(timestamp);

  const lastRepetition = first(results)?.timestamp;

  const lastRepetitionBeforeDays =
    lastRepetition && convertTimestampToDay(timestamp - lastRepetition);

  const lastCorrectness = first(results)?.correctness;

  const lastMastery =
    lastRepetition && getMasteryTimestamp(lastRepetition).mastery;

  const numberOfRepetitions = results.length;

  const learningState: LearningState =
    description.isIntroduction && numberOfRepetitions > 0
      ? 'learned'
      : lastRepetitionBeforeDays === undefined ||
          (mastery < notLearnedThreshold &&
            lastRepetitionBeforeDays > halfTimeDaysThresholdForLearned)
        ? 'notLearned'
        : mastery <= repeatMasteryThreshold
          ? halfTimeDays > halfTimeDaysThresholdForLearned
            ? 'forRepeat'
            : 'learningForRepeat'
          : halfTimeDays > halfTimeDaysThresholdForLearned
            ? 'learned'
            : 'learning';

  return {
    mastery,
    lastMastery,
    lastCorrectness,
    lastRepetition,
    numberOfRepetitions,
    learningState,
    halfTimeDays,
    ...otherStatistics,
  } satisfies TaskDescriptionStatisticsItem;
};
