import { LearningState } from '../model';
import {
  SortingFunctionCreator,
  TaskDescriptionWithStatistics,
} from './learnScheduler.model';
import { convertToMap } from './learnScheduler.utils';
import { difference, flatten, intersection, uniq } from 'lodash';

export const createParentSortingFunction: SortingFunctionCreator = ({
  scheduled,
  all,
}) => {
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
};

export const createLearningStateSortingFunction: SortingFunctionCreator =
  () => {
    const learningStateValues: Record<LearningState, number> = {
      forRepeat: 2,
      learning: 2,
      learned: 0,
      notLearned: 1,
    };
    return (a, b): number =>
      learningStateValues[b.learningState] -
      learningStateValues[a.learningState];
  };

export const createLinkedSortingFunction: SortingFunctionCreator = ({
  scheduled,
  all,
}) => {
  const relevantForLinkingMap = {
    ...convertToMap(scheduled),
    ...convertToMap(
      all.filter((description) => description.learningState === 'learning'),
    ),
  };
  const countLinks = (description: TaskDescriptionWithStatistics) =>
    flatten([description.confusedWith ?? [], description.equalTo ?? []]).filter(
      (value) => relevantForLinkingMap[value],
    ).length;
  return (a, b): number => countLinks(b) - countLinks(a);
};

const createInstructionSortingFunction: SortingFunctionCreator = ({
  scheduled,
  all,
}) => {
  const knownSubjects = all
    .filter((description) => description.learningState !== 'notLearned')
    .flatMap((description) => description.subjects ?? []);
  const scheduledSubjects = scheduled.flatMap(
    (description) => description.subjects ?? [],
  );

  const unknownScheduledSubjects = difference(scheduledSubjects, knownSubjects);

  return (a, b) =>
    a.isIntroduction &&
    a.subjects?.every((subject) => unknownScheduledSubjects.includes(subject))
      ? 1
      : b.isIntroduction &&
          b.subjects?.every((subject) =>
            unknownScheduledSubjects.includes(subject),
          )
        ? -1
        : a.isIntroduction &&
            a.subjects?.every((subject) => b.subjects?.includes(subject))
          ? 1
          : b.isIntroduction &&
              b.subjects?.every((subject) => a.subjects?.includes(subject))
            ? -1
            : 0;
};

export const createRelevanceSortingFunction: SortingFunctionCreator =
  () => (a, b) =>
    (a.relevance ?? 0) - (b.relevance ?? 0);

export const createComplexitySortingFunction: SortingFunctionCreator =
  () => (a, b) =>
    (a.complexity ?? 0) - (b.complexity ?? 0);

export const createCategorySortingFunction: SortingFunctionCreator = ({
  scheduled,
  all,
}) => {
  const learning = all.filter(
    (description) => description.learningState === 'learning',
  );
  const learningAndScheduledCategories = uniq(
    [...scheduled, ...learning].flatMap(
      (description) => description.categories ?? [],
    ),
  );

  return (a, b) =>
    intersection(b.categories ?? [], learningAndScheduledCategories).length -
    intersection(a.categories ?? [], learningAndScheduledCategories).length;
};

export const sortingFunctionCreators = [
  createParentSortingFunction,
  createLearningStateSortingFunction,
  createInstructionSortingFunction,
  createRelevanceSortingFunction,
  createComplexitySortingFunction,
  createCategorySortingFunction,
  createLinkedSortingFunction,
];
