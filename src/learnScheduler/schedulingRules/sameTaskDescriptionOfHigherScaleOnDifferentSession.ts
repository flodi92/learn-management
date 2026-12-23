import { intersection } from 'lodash';
import { SchedulingRule } from '../learnScheduler.model';

export const sameTaskDescriptionOfHigherScaleOnDifferentSession: SchedulingRule =
  {
    id: 'sameTaskDescriptionOfHigherScaleOnDifferentSession',
    hasLessPriorityThan: ['noIntroductionByRegularScheduling'],
    sortingFunctionCreator:
      ({ scheduled }) =>
      (a, b) => {
        if (
          a.scale === 2 &&
          intersection(
            a.parents ?? [],
            scheduled.map((value) => value.id),
          ).length
        ) {
          return 1;
        }
        if (
          b.scale === 2 &&
          intersection(
            b.parents ?? [],
            scheduled.map((value) => value.id),
          ).length
        ) {
          return -1;
        }

        return 0;
      },
  };
