import { first } from 'lodash';
import {
  correctnessThreshold,
  initialHalfTimeDays,
  initialIterationBonusFactor,
  iterationBonusFactor,
} from '../utils.constants';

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
      nextCorrectness: earlier === undefined ? undefined : earlier.correctness,
    };
  });

  let console = '';

  const halfTimeDays = enrichedResults.reduce(
    (
      acc,
      { correctness, beforeDays, daysBetween, nextCorrectness },
      _,
      arr,
    ) => {
      const beforeDaysOfFirst = first(arr)!.beforeDays;

      const quotientA =
        daysBetween === undefined
          ? 0
          : daysBetween + beforeDays - beforeDaysOfFirst;
      const a =
        daysBetween === undefined ||
        nextCorrectness === undefined ||
        quotientA === 0
          ? 0
          : (daysBetween * nextCorrectness) / quotientA;

      const b = 1 - a;

      const iterationBonus =
        daysBetween === undefined
          ? 1 + initialIterationBonusFactor * correctness
          : 1 + a * iterationBonusFactor * correctness;

      const buffer =
        (a * (daysBetween ?? 0) * correctness + b * acc) * iterationBonus;

      // console +=
      //   '\n' +
      //   JSON.stringify(
      //     Object.fromEntries(
      //       Object.entries({
      //         correctness,
      //         daysBetween,
      //         beforeDays,
      //         iterationBonus,
      //         a,
      //         b,
      //         acc,
      //         buffer,
      //       }).map(([key, value]) => [key, Number(value?.toFixed(4))]),
      //     ),
      //   );

      return buffer;
    },
    initialHalfTimeDays,
  );

  const lastGoodRepetitionBeforeDays = enrichedResults.find(
    (result) => result.correctness > correctnessThreshold,
  )?.beforeDays;

  const lastGoodRepetitionBeforeDaysAtLeast1 =
    lastGoodRepetitionBeforeDays === undefined
      ? undefined
      : Math.max(1, lastGoodRepetitionBeforeDays);

  const mastery =
    lastGoodRepetitionBeforeDaysAtLeast1 === undefined
      ? 0
      : converge0(halfTimeDays, lastGoodRepetitionBeforeDaysAtLeast1);

  return { mastery, halfTimeDays, console };
};
