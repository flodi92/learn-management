import { computeAllStatistics } from '../learnScheduler/assembleNextSession';
import { prioritize } from '../learnScheduler/prioritize';
import {
  TaskDescription,
  TaskDescriptionWithStatistics,
  TimedResult,
} from '../model';
import { millisecondsPerDay } from '../utils.constants';

const numberOfPredictedDays = 365;
const countPerLearning = 15;

export const predictLearnedTimestamps = (
  taskDescriptions: TaskDescription[],
  results: TimedResult[],
  startTimestamp: number,
) => {
  const learningTimes = Array.from({ length: numberOfPredictedDays }).map(
    (_, idx) => startTimestamp + idx * millisecondsPerDay,
  );
  results = [...results];
  const learnedTimestamps: Record<string, number> = {};
  const sessions: Record<number, TaskDescriptionWithStatistics[]> = {};

  learningTimes.forEach((timestamp) => {
    let allStatistics: TaskDescriptionWithStatistics[] = computeAllStatistics(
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

    allStatistics = computeAllStatistics(taskDescriptions, results, timestamp);

    allStatistics
      .filter(
        (item) =>
          item.learningState === 'learned' &&
          learnedTimestamps[item.id] === undefined,
      )
      .forEach((item) => (learnedTimestamps[item.id] = timestamp));

    sessions[timestamp] = session;
  });
  return { learnedTimestamps, sessions };
};
