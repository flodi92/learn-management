import { TaskDescriptionWithStatistics } from '../../model';
import { convertToMap } from '../../utils';
import { SchedulingRule } from '../learnScheduler.model';

export const learnChildrenAfterParents: SchedulingRule = {
  id: 'learnChildrenAfterParents',
  hasLessPriorityThan: [
    'noIntroductionByRegularScheduling',
    'sameTaskDescriptionOfHigherScaleOnDifferentSession',
    'prioritizeLearningStates',
  ],
  sortingFunctionCreator: ({ scheduled, all }) => {
    const isAncestorOf = (
      x: TaskDescriptionWithStatistics,
      y: TaskDescriptionWithStatistics,
    ) => y.ancestors.includes(x.id);

    return (a, b) => (isAncestorOf(a, b) ? -1 : isAncestorOf(b, a) ? 1 : 0);
  },
};
