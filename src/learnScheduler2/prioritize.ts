import { TaskDescriptionWithStatistics } from './learnScheduler.model';
import {
  FilterFunction,
  Priorization,
  SchedulingState,
  SortingFunctionCreator,
} from './learnScheduler.model';
import { move } from './learnScheduler.utils';
import { filterFunctions } from './prioritize.filterFunctions';
import { sortingFunctionCreators } from './prioritize.sortingFunctionCreators';

const createPrioritizeStep =
  (sortingFunctionCreators: SortingFunctionCreator[]) =>
  (priorization: Priorization, state: SchedulingState) => {
    let { scheduled, canBeScheduled, all } = priorization;
    const sortingFunctions = sortingFunctionCreators.map((creator) =>
      creator(priorization),
    );

    const sortingFunction = (
      a: TaskDescriptionWithStatistics,
      b: TaskDescriptionWithStatistics,
    ) => {
      for (const currentSortingFunction of sortingFunctions) {
        const result = currentSortingFunction(a, b);
        if (result !== 0) return result;
      }
      return 0;
    };

    scheduled = scheduled.sort(sortingFunction);
    canBeScheduled = canBeScheduled.sort(sortingFunction);

    if (state === 'toFewScheduled') {
      const movedId = canBeScheduled[0]?.id;
      if (movedId) {
        [canBeScheduled, scheduled] = move(canBeScheduled, scheduled, movedId);
      }
    } else {
      const movedId =
        canBeScheduled.length === 0
          ? undefined
          : canBeScheduled[canBeScheduled.length - 1]?.id;
      if (movedId) {
        [scheduled, canBeScheduled] = move(scheduled, canBeScheduled, movedId);
      }
    }
    return { scheduled, canBeScheduled, all };
  };

const createPrioritize = (
  createSortingFunctions: SortingFunctionCreator[],
  filterFunctions: FilterFunction[],
  getSchedulingState: (priorization: Priorization) => SchedulingState,
) => {
  const prioritizeStep = createPrioritizeStep(createSortingFunctions);
  const filterFunction = (descriptions: TaskDescriptionWithStatistics[]) =>
    filterFunctions.reduce((acc, func) => func(acc), descriptions);
  return (descriptions: TaskDescriptionWithStatistics[]) => {
    let buffer: Priorization = {
      canBeScheduled: filterFunction(descriptions),
      scheduled: [],
      all: descriptions,
    };
    for (let i = 0; i < 1000; i++) {
      buffer = prioritizeStep(buffer, getSchedulingState(buffer));
    }
    return buffer;
  };
};

export const prioritize = (
  canBeScheduled: TaskDescriptionWithStatistics[],
  numberOfTaskDescriptionsToBeScheduled: number,
) =>
  createPrioritize(sortingFunctionCreators, filterFunctions, ({ scheduled }) =>
    scheduled.length < numberOfTaskDescriptionsToBeScheduled
      ? 'toFewScheduled'
      : scheduled.length > numberOfTaskDescriptionsToBeScheduled
        ? 'toMuchScheduled'
        : 'enoughScheduled',
  )(canBeScheduled).scheduled;
