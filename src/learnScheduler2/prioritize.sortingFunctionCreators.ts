import { SortingFunctionCreator } from './learnScheduler.model';
import { convertToMap } from './learnScheduler.utils';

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

export const sortingFunctionCreators = [
  createProgressSortingFunction,
  createLinkedSortingFunction,
];
