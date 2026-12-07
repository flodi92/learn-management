import { LearningState } from '../model';
import { SortingFunctionCreator } from './learnScheduler.model';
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
  return (a, b) =>
    a.parents?.some((parent) => notLearnedMap[parent] && !scheduledMap[parent])
      ? 1
      : b.parents?.some(
            (parent) => notLearnedMap[parent] && !scheduledMap[parent],
          )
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
  return (a, b): number =>
    (b.confusedWith?.filter((value) => relevantForLinkingMap[value]).length ??
      0) +
    (b.equalTo?.filter((value) => relevantForLinkingMap[value]).length ?? 0) -
    ((a.confusedWith?.filter((value) => relevantForLinkingMap[value]).length ??
      0) +
      (a.equalTo?.filter((value) => relevantForLinkingMap[value]).length ?? 0));
};

const createInstructionSortingFunction: SortingFunctionCreator = ({
  scheduled,
  all,
}) => {
  const knownSubjects = flatten(
    all
      .filter((description) => description.learningState !== 'notLearned')
      .map((description) => description.subjects ?? []),
  );
  const scheduledSubjects = flatten(
    scheduled.map((description) => description.subjects ?? []),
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
    flatten(
      [...scheduled, ...learning].map(
        (description) => description.categories ?? [],
      ),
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
