import { flatten } from 'lodash';
import { TaskDescriptionWithStatistics } from '../../model';
import { convertToMap } from '../../utils';
import { SchedulingRule } from '../learnScheduler.model';

export const learnLinkedDescriptionsTogether: SchedulingRule = {
  id: 'learnLinkedDescriptionsTogether',
  hasLessPriorityThan: ['prioritizeByRelevance'],
  sortingFunctionCreator: ({ scheduled, all }) => {
    const relevantForLinkingMap = {
      ...convertToMap(scheduled),
      ...convertToMap(
        all.filter(
          (description) =>
            description.learningState === 'learning' ||
            description.learningState === 'learningForRepeat',
        ),
      ),
    };
    const countLinks = (description: TaskDescriptionWithStatistics) =>
      flatten([
        description.confusedWith ?? [],
        description.equalTo ?? [],
      ]).filter((value) => relevantForLinkingMap[value]).length;
    return (a, b): number => countLinks(b) - countLinks(a);
  },

  maximizeTowards1: {
    linkedIndicator: ({ all, scheduled }) => {
      const scheduledLearningOrForRepeat = convertToMap(
        scheduled.filter(
          (d) =>
            d.learningState === 'learning' || d.learningState === 'forRepeat',
        ),
      );

      const allLearningOrForRepeat = convertToMap(
        all.filter(
          (d) =>
            d.learningState === 'learning' || d.learningState === 'forRepeat',
        ),
      );

      const equalToAndRelatedOccurances = Object.values(
        scheduledLearningOrForRepeat,
      )
        .map((value) => {
          let scheduledRelatedOccurances =
            value.confusedWith?.filter((id) => scheduledLearningOrForRepeat[id])
              .length ?? 0;

          let expectedRelatedOccurances =
            value.confusedWith?.filter((id) => allLearningOrForRepeat[id])
              .length ?? 0;

          scheduledRelatedOccurances +=
            value.equalTo?.filter((id) => scheduledLearningOrForRepeat[id])
              .length ?? 0;

          expectedRelatedOccurances +=
            value.equalTo?.filter((id) => allLearningOrForRepeat[id]).length ??
            0;

          return { scheduledRelatedOccurances, expectedRelatedOccurances };
        })
        .reduce(
          (acc, { scheduledRelatedOccurances, expectedRelatedOccurances }) => ({
            scheduledRelatedOccurances:
              acc.scheduledRelatedOccurances + scheduledRelatedOccurances,
            expectedRelatedOccurances:
              acc.expectedRelatedOccurances + expectedRelatedOccurances,
          }),
          { scheduledRelatedOccurances: 0, expectedRelatedOccurances: 0 },
        );

      return (
        equalToAndRelatedOccurances.scheduledRelatedOccurances /
        equalToAndRelatedOccurances.expectedRelatedOccurances
      );
    },
  },
};
