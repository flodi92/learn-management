export interface MasteryResult {
  beforeDays: number;
  correctness: number; /* [0, 1] */
}

const converge0 = (halfTime: number, val: number) =>
  halfTime / (val + halfTime);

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
        : earlier.beforeDays - current.beforeDays;

    return {
      ...current,
      daysBetween,
    };
  });

  let halfTime = enrichedResults.reduce(
    (acc, { correctness, daysBetween }, idx) => {
      if (daysBetween === undefined) {
        return acc;
      }

      const weighedHalfTime = correctness * daysBetween;

      return (weighedHalfTime * Math.pow(2, idx) + acc) / 2;
    },
    0,
  );

  halfTime = halfTime === 0 ? 1 : halfTime;

  const lastGoodRepetitionBeforeDays = enrichedResults.find(
    (result) => result.correctness > 0.5,
  )?.beforeDays;

  const mastery =
    lastGoodRepetitionBeforeDays === undefined
      ? 0
      : converge0(halfTime, lastGoodRepetitionBeforeDays);

  return { mastery, halfTime };
};
