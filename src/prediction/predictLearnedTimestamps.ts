import { computeAllStatistics } from '../learnScheduler/assembleNextSession';
import { prioritize } from '../learnScheduler/prioritize';
import {
  TaskDescription,
  TaskDescriptionWithStatistics,
  TimedResult,
} from '../model';
import { millisecondsPerDay } from '../utils.constants';

const learningTimes = Array.from({ length: 365 }).map(
  (_, idx) => Date.now() + idx * millisecondsPerDay,
);

const countPerLearning = 15;

export const predictLearnedTimestamps = (
  taskDescriptions: TaskDescription[],
  results: TimedResult[],
) => {
  results = [...results];
  const learnedTimestamps: Record<string, number> = {};
  learningTimes.forEach((timestamp) => {
    const allStatistics: TaskDescriptionWithStatistics[] = computeAllStatistics(
      taskDescriptions,
      results,
      timestamp,
    );
    const session = prioritize(allStatistics, countPerLearning);

    const newResults = session.map((description): TimedResult => ({
      id: description.id,
      timestamp,
      correctness: 1, // Math.random() >= description.mastery ? 1 : 0,
    }));
    results.push(...newResults);

    allStatistics
      .filter(
        (item) =>
          item.learningState === 'learned' &&
          learnedTimestamps[item.id] === undefined,
      )
      .forEach((item) => (learnedTimestamps[item.id] = timestamp));
  });
  return learnedTimestamps;
};
