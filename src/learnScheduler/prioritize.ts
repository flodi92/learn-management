import { difference, random, uniq } from 'lodash';
import {
  InjectionFunctionCreator,
  Priorization,
  SchedulingState,
  SortingFunctionCreator,
} from './learnScheduler.model';
import { TaskDescriptionWithStatistics } from '../model';
import {
  injectionFunctionCreators,
  sortingFunctionCreators,
} from './schedulingRules/schedulingRules.compilations';
import { isNotUndefined } from '../utils';

const createAssembleSession =
  (injectionFunctionCreators: InjectionFunctionCreator[]) =>
  (priorization: Priorization) =>
    priorization.scheduled.reduce<TaskDescriptionWithStatistics[]>(
      (session, description) => {
        const injections = injectionFunctionCreators
          .map((creator) =>
            creator({ ...priorization, scheduled: session })(description),
          )
          .filter(isNotUndefined);
        return uniq([...session, ...injections, description]);
      },
      [],
    );

const createPrioritizeStep =
  (
    sortingFunctionCreators: SortingFunctionCreator[],
    assembleSession: ReturnType<typeof createAssembleSession>,
  ) =>
  (priorization: Priorization, state: SchedulingState) => {
    let { scheduled, canBeScheduled, all } = priorization;
    const sortingFunctions = sortingFunctionCreators.map((creator) =>
      creator(priorization),
    );
    const notInSession = difference(
      canBeScheduled,
      assembleSession(priorization),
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

    if (state === 'toFewScheduled' && notInSession.length > 0) {
      const { moved } = takeRandomOfEquallyRankedLeadingItems(
        notInSession.sort(sortingFunction),
      );
      canBeScheduled = canBeScheduled.filter((item) => item !== moved);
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
  assembleSession: ReturnType<typeof createAssembleSession>,
  getSchedulingState: (priorization: Priorization) => SchedulingState,
) => {
  const prioritizeStep = createPrioritizeStep(
    createSortingFunctions,
    assembleSession,
  );
  return (descriptions: TaskDescriptionWithStatistics[]) => {
    let buffer: Priorization = {
      canBeScheduled: descriptions,
      scheduled: [],
      all: descriptions,
    };

    for (let i = 0, steps = Infinity; i < steps; i++) {
      const schedulingState = getSchedulingState(buffer);

      if (steps === Infinity && schedulingState === 'toMuchScheduled') {
        steps = i * 2;
      }

      if (
        steps === Infinity &&
        difference(buffer.canBeScheduled, assembleSession(buffer)).length === 0
      )
        break;

      buffer = prioritizeStep(buffer, getSchedulingState(buffer));
    }
    return buffer;
  };
};

export const prioritize = (
  canBeScheduled: TaskDescriptionWithStatistics[],
  numberOfTaskDescriptionsToBeScheduled: number,
) => {
  const assembleSession = createAssembleSession(injectionFunctionCreators);
  const priorization = createPrioritize(
    sortingFunctionCreators,
    assembleSession,
    (current) =>
      assembleSession(current).length < numberOfTaskDescriptionsToBeScheduled
        ? 'toFewScheduled'
        : 'toMuchScheduled',
  )(canBeScheduled);

  return assembleSession(priorization);
};
