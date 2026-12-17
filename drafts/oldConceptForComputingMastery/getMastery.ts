const converge0 = (a: number) => (val: number) => a / (val + a);
const converge1 = (a: number) => (val: number) => 1 - converge0(a)(val);

const forgetDays = converge0(10 /* day until half forgotten */);
const keepDays = converge1(10);

const keepRepetitions = converge1(3);
export interface MasteryResult {
  beforeDays: number;
  correctness: number; /* [0, 1] */
}

const sqrtKeepSign = (val: number) => Math.sign(val) * Math.sqrt(Math.abs(val));

export const getMastery = (results: MasteryResult[]) => {
  results.forEach((result) => {
    if (result.correctness < 0 || result.correctness > 1) {
      {
        throw new Error(
          `correctness of result ${JSON.stringify(result)} should be in range between 0 and 1 inclusive`,
        );
      }
    }
  });

  const summedRepetitionsMasteries = results
    .sort((a, b) => a.beforeDays - b.beforeDays)
    .map(({ beforeDays, correctness }, idx, arr) => {
      const nextEarlier = arr[idx + 1];
      const factor1 = 0.5;
      const factor2 = 1 - factor1;
      const keptOverTimeOfThisRepetition =
        factor1 * Math.sqrt(forgetDays(beforeDays) * correctness);

      if (!nextEarlier) {
        return keptOverTimeOfThisRepetition;
      }

      const rewardForKeepingBetweenRepetitions =
        factor2 *
        sqrtKeepSign(
          keepDays(nextEarlier.beforeDays - beforeDays) *
            (0.5 * nextEarlier.correctness + 1.5 * correctness - 1),
        );

      return sqrtKeepSign(
        keptOverTimeOfThisRepetition + rewardForKeepingBetweenRepetitions,
      );
    })
    .map((current) => {
      if (current < -1 || current > 1) {
        throw new Error('value for repetition should be in range -1 to 1');
      }
      return current;
    });

  const summedRepetitionsMastery = summedRepetitionsMasteries.reduce(
    (sum, current) => sum + current,
    0,
  );

  return keepRepetitions(Math.max(summedRepetitionsMastery, 0));
};
