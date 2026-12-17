import { isNotUndefined } from '../utils';
import { schedulingRules } from './schedulingRules';

export const sortedRulesWithSortingFunctionCreator = schedulingRules
  .filter((rule) => rule.sortingFunctionCreator)
  .sort((a, b) =>
    a.hasLessPriorityThan?.includes(b.id)
      ? 1
      : b.hasLessPriorityThan?.includes(a.id)
        ? -1
        : 0,
  );

export const sortingFunctionCreators = sortedRulesWithSortingFunctionCreator
  .map((rule) => rule.sortingFunctionCreator)
  .filter(isNotUndefined);

export const getResultsOfTaskDescriptions = schedulingRules
  .map((rule) => rule.selectResults)
  .find(isNotUndefined)!;

export const injectionFunctionCreators = schedulingRules
  .map((rule) => rule.injectionFunctionCreator)
  .filter(isNotUndefined);
