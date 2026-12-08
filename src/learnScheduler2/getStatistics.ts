import { last } from 'lodash';
import { TimedResult, LearningState } from '../model';
import { convertTimestampToDay } from '../utils';
import { getMastery } from './getMastery';

export const getStatistics = (results: TimedResult[], timestamp: number) => {
  results = results
    .sort((a, b) => b.timestamp - a.timestamp)
    .filter((result) => result.timestamp < timestamp);

  const getMasteryTimestamp = (referenceTimestamp: number) =>
    getMastery(
      results.map(({ timestamp, correctness }) => ({
        beforeDays: convertTimestampToDay(referenceTimestamp - timestamp),
        correctness,
      })),
    );

  const mastery = getMasteryTimestamp(timestamp);

  const lastRepetition = last(results)?.timestamp ?? 0;

  const lastCorrectness = last(results)?.correctness;

  const lastMastery = getMasteryTimestamp(lastRepetition);

  const numberOfRepetitions = results.length;

  const learningState: LearningState =
    mastery < 0.1
      ? 'notLearned'
      : mastery > 0.7
        ? 'learned'
        : lastMastery > 0.7
          ? 'forRepeat'
          : 'learning';

  return {
    mastery,
    lastMastery,
    lastCorrectness,
    lastRepetition,
    numberOfRepetitions,
    learningState,
    isLearned: true,
    isDue: true,
    stability: 2,
  };
};
