import { SchedulingRule } from '../learnScheduler.model';

export const prioritizeByRelevance: SchedulingRule = {
  id: 'prioritizeByRelevance',
  hasLessPriorityThan: ['prioritizeLearningStates'],
  sortingFunctionCreator: () => (a, b) =>
    (a.relevance ?? 0) - (b.relevance ?? 0),
};

