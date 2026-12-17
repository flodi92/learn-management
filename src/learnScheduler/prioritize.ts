import { random } from 'lodash';
import {
  Priorization,
  SchedulingState,
  SortingFunctionCreator,
} from './learnScheduler.model';
import { TaskDescriptionWithStatistics } from '../model';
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

    const takeRandomOfEquallyRankedLeadingItems = (
      sorted: TaskDescriptionWithStatistics[],
    ) => {
      const maxIndex = sorted.findIndex(
        (current, idx, arr) =>
          !arr[idx + 1] || sortingFunction(current, arr[idx + 1]) !== 0,
      );
      const movedIndex = random(0, maxIndex);
      return {
        moved: sorted[movedIndex],
        rest: sorted.filter((_, idx) => idx !== movedIndex),
      };
    };

    if (state === 'toFewScheduled' && canBeScheduled.length > 0) {
      const { moved, rest } =
        takeRandomOfEquallyRankedLeadingItems(canBeScheduled);
      canBeScheduled = rest;
      scheduled = [...scheduled, moved];
    } else if (scheduled.length > 0) {
      const { moved, rest } = takeRandomOfEquallyRankedLeadingItems(
        scheduled.reverse(),
      );
      scheduled = rest.reverse();
      canBeScheduled = [...canBeScheduled, moved];
    }

    return { scheduled, canBeScheduled, all };
  };

const createPrioritize = (
  createSortingFunctions: SortingFunctionCreator[],
  getSchedulingState: (priorization: Priorization) => SchedulingState,
) => {
  const prioritizeStep = createPrioritizeStep(createSortingFunctions);
  return (descriptions: TaskDescriptionWithStatistics[]) => {
    let buffer: Priorization = {
      canBeScheduled: descriptions,
      scheduled: [],
      all: descriptions,
    };
    for (let i = 0, steps = Infinity; i < steps; i++) {
      const schedulingState = getSchedulingState(buffer);

      if (steps === Infinity && schedulingState === 'enoughScheduled') {
        steps = i * 2;
      }

      buffer = prioritizeStep(buffer, getSchedulingState(buffer));
    }
    return buffer;
  };
};

export const prioritize = (
  canBeScheduled: TaskDescriptionWithStatistics[],
  numberOfTaskDescriptionsToBeScheduled: number,
) =>
  createPrioritize(sortingFunctionCreators, ({ scheduled }) =>
    scheduled.length < numberOfTaskDescriptionsToBeScheduled
      ? 'toFewScheduled'
      : scheduled.length > numberOfTaskDescriptionsToBeScheduled
        ? 'toMuchScheduled'
        : 'enoughScheduled',
  )(canBeScheduled).scheduled;
