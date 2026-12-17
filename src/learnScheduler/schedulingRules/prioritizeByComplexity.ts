import { SchedulingRule } from '../learnScheduler.model';

export const prioritizeByComplexity: SchedulingRule = {
  id: 'prioritizeByComplexity',
  hasLessPriorityThan: ['learnCategoriesTogether'],
  sortingFunctionCreator: () => (a, b) =>
    (a.complexity ?? 0) - (b.complexity ?? 0),
};

