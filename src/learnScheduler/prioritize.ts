import { random } from 'lodash';
import {
  FilterFunctionCreator,
  InjectionFunctionCreator,
  Priorization,
  SchedulingState,
  SortingFunctionCreator,
} from './learnScheduler.model';
import { TaskDescriptionWithStatistics } from '../model';
import {
  filterFunctionCreators,
  injectionFunctionCreators,
  sortingFunctionCreators,
} from './schedulingRules/schedulingRules.compilations';
import { isNotUndefined } from '../utils';

const createPrioritizeStep =
  (
    sortingFunctionCreators: SortingFunctionCreator[],
    filterFunctionCreators: FilterFunctionCreator[],
    injectionFunctionCreators: InjectionFunctionCreator[],
  ) =>
  (priorization: Priorization, state: SchedulingState) => {
    let { scheduled, canBeScheduled, all, injectionMap } = priorization;
    const sortingFunctions = sortingFunctionCreators.map((creator) =>
      creator(priorization),
    );

    const filterFunctions = filterFunctionCreators.map((creator) =>
      creator(priorization),
    );

    const injectionFunctions = injectionFunctionCreators.map((creator) =>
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

    const filterFunction = (description: TaskDescriptionWithStatistics) =>
      filterFunctions.every((currentFilterFunction) =>
        currentFilterFunction(description),
      );

    const injectionFunction = (description: TaskDescriptionWithStatistics) =>
      injectionFunctions
        .map((currentInjectionFunction) =>
          currentInjectionFunction(description),
        )
        .filter(isNotUndefined);

    scheduled = scheduled.sort(sortingFunction);
    canBeScheduled = canBeScheduled.sort(sortingFunction);

    const filteredCanBeScheduled = canBeScheduled.filter(filterFunction);

    const takeRandomOfEquallyRankedLeadingItems = (
      sorted: TaskDescriptionWithStatistics[],
    ) => {
      // const maxIndex = sorted.findIndex(
      //   (current, idx, arr) =>
      //     !arr[idx + 1] || sortingFunction(current, arr[idx + 1]) !== 0,
      // );
      // const movedIndex = random(0, maxIndex); @todo
      const movedIndex = 0;
      return sorted[movedIndex];
    };

    if (state === 'toFewScheduled' && filteredCanBeScheduled.length > 0) {
      const moved = takeRandomOfEquallyRankedLeadingItems(
        filteredCanBeScheduled,
      );
      canBeScheduled = canBeScheduled.filter(
        (description) => description.id !== moved.id,
      );
      scheduled = [...scheduled, moved];

      const injection = injectionFunction(moved);
      if (injection.length) {
        injectionMap[moved.id] = injection;
        canBeScheduled = canBeScheduled.filter(
          (description) =>
            !(injection ?? [])
              .map((injected) => injected.id)
              .includes(description.id),
        );
      }
    } else if (scheduled.length > 0) {
      const moved = takeRandomOfEquallyRankedLeadingItems(scheduled.reverse());
      scheduled = scheduled.filter(
        (description) => description.id !== moved.id,
      );
      canBeScheduled = [
        ...canBeScheduled,
        ...(injectionMap[moved.id] ?? []),
        moved,
      ];

      delete injectionMap[moved.id];
    }

    return { scheduled, canBeScheduled, all, injectionMap };
  };

const createPrioritize = (
  createSortingFunctions: SortingFunctionCreator[],
  filterFunctionCreators: FilterFunctionCreator[],
  injectionFunctions: InjectionFunctionCreator[],
  getSchedulingState: (priorization: Priorization) => SchedulingState,
) => {
  const prioritizeStep = createPrioritizeStep(
    createSortingFunctions,
    filterFunctionCreators,
    injectionFunctions,
  );
  return (descriptions: TaskDescriptionWithStatistics[]) => {
    let buffer: Priorization = {
      canBeScheduled: descriptions,
      scheduled: [],
      all: descriptions,
      injectionMap: {},
    };

    // for (let i = 0, steps = Infinity; i < steps; i++) {
    //   const schedulingState = getSchedulingState(buffer);

    //   if (steps === Infinity && schedulingState === 'toMuchScheduled') {
    //     steps = i * 2;
    //   }

    //   if (steps === Infinity && buffer.canBeScheduled.length === 0) break;

    //   buffer = prioritizeStep(buffer, getSchedulingState(buffer));
    // }

    let schedulingState: SchedulingState | undefined;

    do {
      schedulingState = getSchedulingState(buffer);
      if (buffer.canBeScheduled.length === 0) break;

      buffer = prioritizeStep(buffer, getSchedulingState(buffer));
    } while (schedulingState !== 'toMuchScheduled');

    return buffer;
  };
};

export const prioritize = (
  canBeScheduled: TaskDescriptionWithStatistics[],
  numberOfTaskDescriptionsToBeScheduled: number,
) => {
  const { scheduled, injectionMap } = createPrioritize(
    sortingFunctionCreators,
    filterFunctionCreators,
    injectionFunctionCreators,
    ({ scheduled, injectionMap }) => {
      const length =
        scheduled.length +
        Object.values(injectionMap).flatMap((descriptions) => descriptions)
          .length;

      return length < numberOfTaskDescriptionsToBeScheduled
        ? 'toFewScheduled'
        : 'toMuchScheduled';
    },
  )(canBeScheduled);

  return scheduled.flatMap((description) => [
    ...(injectionMap[description.id] ?? []),
    description,
  ]);
};
