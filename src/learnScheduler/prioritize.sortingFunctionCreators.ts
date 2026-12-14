import { isNotUndefined } from '../utils';
import { schedulingRules } from './schedulingRules';

export const sortedRules = schedulingRules
  .filter((rule) => rule.sortingFunctionCreator)
  .sort((a, b) =>
    a.hasLessPriorityThan?.includes(b.id)
      ? 1
      : b.hasLessPriorityThan?.includes(a.id)
        ? -1
        : 0,
  );

export const sortingFunctionCreators = sortedRules
  .map((rule) => rule.sortingFunctionCreator)
  .filter(isNotUndefined);
