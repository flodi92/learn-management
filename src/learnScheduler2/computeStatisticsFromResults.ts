import { first } from 'lodash';
import { LearningState, TimedResult } from '../model';
import { convertTimestampToDay } from '../utils';
import { getMastery } from './getMastery';

export const computeStatisticsFromResults = (
  results: TimedResult[],
  timestamp: number,
) => {
  results = [...results]
    .sort((a, b) => b.timestamp - a.timestamp)
    .filter((result) => result.timestamp <= timestamp);

  const getMasteryTimestamp = (referenceTimestamp: number) =>
    getMastery(
      results.map(({ timestamp, correctness }) => ({
        beforeDays: convertTimestampToDay(referenceTimestamp - timestamp),
        correctness,
      })),
    );

  const mastery = getMasteryTimestamp(timestamp);

  const lastRepetition = first(results)?.timestamp;

  const lastCorrectness = first(results)?.correctness;

  const lastMastery = lastRepetition && getMasteryTimestamp(lastRepetition);

  const numberOfRepetitions = results.length;

  const learningState: LearningState =
    mastery < 0.1
      ? 'notLearned'
      : mastery > 0.7
        ? 'learned'
        : (lastMastery ?? 0) > 0.7
          ? 'forRepeat'
          : 'learning';

  return {
    mastery,
    lastMastery,
    lastCorrectness,
    lastRepetition,
    numberOfRepetitions,
    learningState,
  };
};
