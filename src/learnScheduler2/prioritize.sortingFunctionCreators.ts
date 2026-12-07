import { LearningState } from '../model';
import { SortingFunctionCreator } from './learnScheduler.model';
import { convertToMap } from './learnScheduler.utils';
import { difference, flatten } from 'lodash';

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

const createCategorySortingFunction: SortingFunctionCreator = ({
  scheduled,
}) => {
  const scheduledCategories = Array.from(
    scheduled.reduce((acc, curr) => {
      curr.categories?.forEach((category) => acc.add(category));
      return acc;
    }, new Set<string>()),
  );
  const getRatio = (categories: string[]) =>
    categories.filter((category) => scheduledCategories.includes(category))
      .length / categories.length;

  return (a, b): number =>
    !a.categories?.length || !b.categories?.length
      ? 0
      : getRatio(a.categories) - getRatio(b.categories);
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
