import { SortingFunctionCreator } from './learnScheduler.model';
import { convertToMap } from './learnScheduler.utils';

const createParentSortingFunction: SortingFunctionCreator = ({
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

const createProgressSortingFunction: SortingFunctionCreator = () => {
  return (a, b): number =>
    (a.learningState === 'learning' || a.learningState === 'forRepeat') &&
    !(b.learningState === 'learning' || b.learningState === 'forRepeat')
      ? 1
      : !(a.learningState === 'learning' || a.learningState === 'forRepeat') &&
          (b.learningState === 'learning' || b.learningState === 'forRepeat')
        ? -1
        : 0;
};

const createLinkedSortingFunction: SortingFunctionCreator = ({ scheduled }) => {
  const scheduledMap = convertToMap(scheduled);
  return (a, b): number =>
    (a.confusedWith?.filter((value) => scheduledMap[value]).length ?? 0) +
    (a.equalTo?.filter((value) => scheduledMap[value]).length ?? 0) -
    (b.confusedWith?.filter((value) => scheduledMap[value]).length ?? 0) -
    (b.equalTo?.filter((value) => scheduledMap[value]).length ?? 0);
};

const createRelevanceSortingFunction: SortingFunctionCreator = () => (a, b) =>
  a.relevance ?? 0 - (b.relevance ?? 0);

const createComplexitySortingFunction: SortingFunctionCreator = () => (a, b) =>
  a.complexity ?? 0 - (b.complexity ?? 0);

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
  createProgressSortingFunction,
  createRelevanceSortingFunction,
  createComplexitySortingFunction,
  createCategorySortingFunction,
  createLinkedSortingFunction,
];
