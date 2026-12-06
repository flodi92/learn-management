import { LearningState, TaskDescription, TimedResult } from '../model';

interface AssembleNextSessionProps<TD extends TaskDescription> {
  count: number;
  timestamp: number;
  idTaskDescriptionMapping: Record<string, TD>;
  results: TimedResult[];
}

export const assembleNextSession = <TD extends TaskDescription>({
  count,
  timestamp,
  idTaskDescriptionMapping,
  results,
}: AssembleNextSessionProps<TD>): TD[] => {
  const { correctness, id, timestamp: t, wasConfusedWith } = results[0];

  const tds = Object.values(idTaskDescriptionMapping);

  tds[0];
  throw 'not implemented';
};

interface TaskDescriptionWithStatistics extends TaskDescription {
  mastery: number;
  learningState: LearningState;
}

export const computeOptimizationValue1 = (
  scheduled: TaskDescriptionWithStatistics[],
  all: TaskDescriptionWithStatistics[],
) => {
  return {
    value: Math.min(
      1,
      scheduled.length /
        all.filter((d) => d.learningState === 'learning').length,
    ),

    goal: 'maximizeTowards1',
  };
};

export const computeOptimizationValue2 = (
  scheduled: TaskDescriptionWithStatistics[],
  all: TaskDescriptionWithStatistics[],
) => {
  return {
    value: Math.min(
      1,
      all.filter((d) => d.learningState === 'learning').length /
        scheduled.length,
    ),
    goal: 'maximizeTowards1',
  };
};

export const computeOptimizationValue3 = (
  scheduled: TaskDescriptionWithStatistics[],
  all: TaskDescriptionWithStatistics[],
) => {
  return {
    value:
      scheduled.filter((d) => d.learningState === 'learned').length /
      scheduled.length,
    goal: 'keep0',
  };
};

export const computeOptimizationValue4 = (
  scheduled: TaskDescriptionWithStatistics[],
  all: TaskDescriptionWithStatistics[],
) => {
  const scheduledForRepeat = scheduled.filter(
    (d) => d.learningState === 'forRepeat',
  ).length;
  const allForRepeat = all.filter(
    (d) => d.learningState === 'forRepeat',
  ).length;
  return {
    value: allForRepeat === 0 ? 1 : scheduledForRepeat / allForRepeat,
    goal: 'maximizeTowards1',
  };
};

export const computeOptimizationValue5 = (
  scheduled: TaskDescriptionWithStatistics[],
  all: TaskDescriptionWithStatistics[],
) => {
  const scheduledLearningOrForRepeat = Object.fromEntries(
    scheduled
      .filter(
        (d) =>
          d.learningState === 'learning' || d.learningState === 'forRepeat',
      )
      .map((taskDescription) => [taskDescription.id, taskDescription] as const),
  );

  const allLearningOrForRepeat = Object.fromEntries(
    all
      .filter(
        (d) =>
          d.learningState === 'learning' || d.learningState === 'forRepeat',
      )
      .map((taskDescription) => [taskDescription.id, taskDescription] as const),
  );

  const equalToAndRelatedOccurances = Object.values(
    scheduledLearningOrForRepeat,
  )
    .map((value) => {
      let scheduledRelatedOccurances =
        value.confusedWith?.filter((id) => scheduledLearningOrForRepeat[id])
          .length ?? 0;

      let expectedRelatedOccurances =
        value.confusedWith?.filter((id) => allLearningOrForRepeat[id]).length ??
        0;

      scheduledRelatedOccurances +=
        value.equalTo?.filter((id) => scheduledLearningOrForRepeat[id])
          .length ?? 0;

      expectedRelatedOccurances +=
        value.equalTo?.filter((id) => allLearningOrForRepeat[id]).length ?? 0;

      return { scheduledRelatedOccurances, expectedRelatedOccurances };
    })
    .reduce(
      (acc, { scheduledRelatedOccurances, expectedRelatedOccurances }) => ({
        scheduledRelatedOccurances:
          acc.scheduledRelatedOccurances + scheduledRelatedOccurances,
        expectedRelatedOccurances:
          acc.expectedRelatedOccurances + expectedRelatedOccurances,
      }),
    );

  const equalToAndRelatedFraction =
    equalToAndRelatedOccurances.expectedRelatedOccurances === 0
      ? 1
      : equalToAndRelatedOccurances.scheduledRelatedOccurances /
        equalToAndRelatedOccurances.expectedRelatedOccurances;

  const categoriesRelatedOccurances = Object.values(
    scheduledLearningOrForRepeat,
  )
    .map((value) => {
      const expectedIds =
        value.categories
          ?.map(
            (category) =>
              Object.values(allLearningOrForRepeat)
                .filter(
                  (current) =>
                    current.categories?.includes(category) &&
                    current.id !== value.id,
                )
                .map((current) => current.id) ?? [],
          )
          .reduce((acc, current) => [...acc, ...current]) ?? [];

      let scheduledRelatedOccurances =
        expectedIds.filter((id) => scheduledLearningOrForRepeat[id]).length ??
        0;

      let expectedRelatedOccurances = expectedIds.length;

      return { scheduledRelatedOccurances, expectedRelatedOccurances };
    })
    .reduce(
      (acc, { scheduledRelatedOccurances, expectedRelatedOccurances }) => ({
        scheduledRelatedOccurances:
          acc.scheduledRelatedOccurances + scheduledRelatedOccurances,
        expectedRelatedOccurances:
          acc.expectedRelatedOccurances + expectedRelatedOccurances,
      }),
    );

  const categoriesRelatedFraction =
    categoriesRelatedOccurances.expectedRelatedOccurances === 0
      ? 1
      : categoriesRelatedOccurances.scheduledRelatedOccurances /
        categoriesRelatedOccurances.expectedRelatedOccurances;

  return {
    value: 0.5 * equalToAndRelatedFraction + 0.5 * categoriesRelatedFraction,
    goal: 'maximizeTowards1',
  };
};
