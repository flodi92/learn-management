import { difference, intersection, uniq } from 'lodash';
import { TaskDescriptionWithStatistics } from '../../model';
import { SchedulingRule } from '../learnScheduler.model';
import { convertToMap } from '../../utils';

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

  maximizeTowards1: {
    categoriesIndicator: ({ all, scheduled }) => {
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

      const categoriesRelatedOccurances = Object.values(
        scheduledLearningOrForRepeat,
      )
        .map((value) => {
          const expectedIds =
            value.categories
              ?.map(
                (category) =>
                  Object.values(allLearningOrForRepeat)
                    .filter(
                      (current) =>
                        current.categories?.includes(category) &&
                        current.id !== value.id,
                    )
                    .map((current) => current.id) ?? [],
              )
              .reduce((acc, current) => [...acc, ...current]) ?? [];

          let scheduledRelatedOccurances =
            expectedIds.filter((id) => scheduledLearningOrForRepeat[id])
              .length ?? 0;

          let expectedRelatedOccurances = expectedIds.length;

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

      const categoriesRelatedFraction =
        categoriesRelatedOccurances.scheduledRelatedOccurances /
        categoriesRelatedOccurances.expectedRelatedOccurances;

      return categoriesRelatedFraction;
    },
  },
};
