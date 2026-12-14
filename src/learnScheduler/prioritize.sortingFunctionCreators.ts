import { schedulingRules } from './schedulingRules';

export const sortedRules = schedulingRules.sort((a, b) =>
  a.hasLessPriorityThan?.includes(b.id)
    ? 1
    : b.hasLessPriorityThan?.includes(a.id)
      ? -1
      : 0,
);

export const sortingFunctionCreators = sortedRules.map(
  (rule) => rule.sortingFunctionCreator,
);
