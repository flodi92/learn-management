import { first } from 'lodash';

export interface MasteryResult {
  beforeDays: number;
  correctness: number; /* [0, 1] */
}

const converge0 = (halfValue: number, val: number) =>
  halfValue / (val + halfValue);

export const getMasteryAndHalftime = (results: MasteryResult[]) => {
  results.forEach((result) => {
    if (result.correctness < 0 || result.correctness > 1) {
      {
        throw new Error(
          `correctness of result ${JSON.stringify(result)} should be in range between 0 and 1 inclusive`,
        );
      }
    }
  });

  results = results.sort((a, b) => a.beforeDays - b.beforeDays);

  const enrichedResults = results.map((current, index, arr) => {
    const earlier = arr[index + 1];
    const daysBetween =
      earlier === undefined
        ? undefined
        : Math.abs(earlier.beforeDays - current.beforeDays);

    return {
      ...current,
      daysBetween,
    };
  });

  const halfTime = enrichedResults.reduce(
    (acc, { correctness, daysBetween, beforeDays }, idx, arr) => {
      const beforeDaysOfFirst = first(arr)!.beforeDays;
      const quotientA =
        daysBetween === undefined
          ? 0
          : daysBetween + beforeDays - beforeDaysOfFirst;
      const a =
        daysBetween === undefined || quotientA === 0
          ? 0
          : daysBetween / quotientA;

      const b = 1 - a;

      const iterationBonus =
        daysBetween === undefined
          ? 1 + 0.25 * correctness
          : 1 + a * 0.5 * correctness;

      return (a * (daysBetween ?? 0) * correctness + b * acc) * iterationBonus;
    },
    0.8,
  );

  const lastGoodRepetitionBeforeDays = enrichedResults.find(
    (result) => result.correctness > 0.5,
  )?.beforeDays;

  const lastGoodRepetitionBeforeDaysAtLeast1 =
    lastGoodRepetitionBeforeDays === undefined
      ? undefined
      : Math.max(1, lastGoodRepetitionBeforeDays);

  const mastery =
    lastGoodRepetitionBeforeDaysAtLeast1 === undefined
      ? 0
      : converge0(halfTime, lastGoodRepetitionBeforeDaysAtLeast1);

  return { mastery, halfTime };
};
