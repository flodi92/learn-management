import { first } from 'lodash';
import { LearningState, TimedResult } from '../model';
import { convertTimestampToDay } from '../utils';
import { getMasteryAndHalftime } from './getMasteryAndHalftime';
import {
  correctnessThreshold,
  halfTimeDaysThresholdForRepeat,
  notLearnedThreshold,
} from '../utils.constants';

export const computeStatisticsFromResults = (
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

  const { mastery, halfTime } = getMasteryTimestamp(timestamp);

  const lastRepetition = first(results)?.timestamp;

  const lastCorrectness = first(results)?.correctness;

  const lastMastery =
    lastRepetition && getMasteryTimestamp(lastRepetition).mastery;

  const numberOfRepetitions = results.length;

  const learningState: LearningState =
    mastery < notLearnedThreshold
      ? 'notLearned'
      : mastery <= correctnessThreshold &&
          halfTime > halfTimeDaysThresholdForRepeat
        ? 'forRepeat'
        : mastery <= correctnessThreshold &&
            halfTime <= halfTimeDaysThresholdForRepeat
          ? 'learning'
          : 'learned';

  return {
    mastery,
    lastMastery,
    lastCorrectness,
    lastRepetition,
    numberOfRepetitions,
    learningState,
    halfTime,
  };
};
