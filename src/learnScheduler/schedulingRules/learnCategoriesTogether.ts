import { difference, intersection, uniq } from 'lodash';
import { TaskDescriptionWithStatistics } from '../../model';
import { SchedulingRule } from '../learnScheduler.model';

export const learnCategoriesTogether: SchedulingRule = {
  id: 'learnCategoriesTogether',
  hasLessPriorityThan: ['learnLinkedDescriptionsTogether'],
  sortingFunctionCreator: ({ scheduled, all }) => {
    const learning = all.filter(
      (description) =>
        description.learningState === 'learning' ||
        description.learningState === 'learningForRepeat',
    );
    const learningAndScheduledCategories = uniq(
      [...scheduled, ...learning].flatMap(
        (description) => description.categories ?? [],
      ),
    );

    const compareCategories = (description: TaskDescriptionWithStatistics) =>
      intersection(description.categories ?? [], learningAndScheduledCategories)
        .length -
      difference(description.categories ?? [], learningAndScheduledCategories)
        .length;

    return (a, b) => compareCategories(b) - compareCategories(a);
  },
};

