import { TaskDescriptionWithStatistics } from '../../model';
import { convertToMap } from '../../utils';
import { SchedulingRule } from '../learnScheduler.model';

export const learnChildrenAfterParents: SchedulingRule = {
  id: 'learnChildrenAfterParents',
  hasLessPriorityThan: [
    'noIntroductionByRegularScheduling',
    'sameTaskDescriptionOfHigherScaleOnDifferentSession',
  ],
  sortingFunctionCreator: ({ scheduled, all }) => {
    const scheduledMap = convertToMap(scheduled);
    const notLearnedMap = convertToMap(
      all.filter((description) => description.learningState === 'notLearned'),
    );
    const hasUnscheduledNotLearnedParent = (
      description: TaskDescriptionWithStatistics,
    ) =>
      description.parents?.some(
        (parent) => notLearnedMap[parent] && !scheduledMap[parent],
      );
    return (a, b) =>
      hasUnscheduledNotLearnedParent(a)
        ? 1
        : hasUnscheduledNotLearnedParent(b)
          ? -1
          : a.parents?.includes(b.id)
            ? 1
            : b.parents?.includes(a.id)
              ? -1
              : 0;
  },
};
