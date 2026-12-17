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
};

