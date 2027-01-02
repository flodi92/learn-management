import {
  TaskDescription,
  TaskDescriptionWithStatistics,
  TimedResult,
} from '../model';

export interface Priorization {
  scheduled: TaskDescriptionWithStatistics[];
  canBeScheduled: TaskDescriptionWithStatistics[];
  all: TaskDescriptionWithStatistics[];
  injectionMap: Record<string, TaskDescriptionWithStatistics[]>;
}

export type SortingFunctionCreator = (
  priorization: Priorization,
) => (
  a: TaskDescriptionWithStatistics,
  b: TaskDescriptionWithStatistics,
) => number;

export type FilterFunctionCreator = (
  priorization: Priorization,
) => (description: TaskDescriptionWithStatistics) => boolean;

export type InjectionFunctionCreator = (
  Priorization: Priorization,
) => (
  description: TaskDescriptionWithStatistics,
) => TaskDescriptionWithStatistics | undefined;

export type SchedulingState = 'toFewScheduled' | 'toMuchScheduled';

export interface ResultOfRelativeTime extends Omit<TimedResult, 'timestamp'> {
  daysBefore: number;
}

export type GroupedResults = Record<string, ResultOfRelativeTime[]>;

export interface DataWithGroupedResults {
  groupedResults: GroupedResults;
}

export interface SnapshotData {
  [id: string]: {
    mastery: number;
    halfTimeDays: number;
    results: ResultOfRelativeTime[];
  };
}
export type SelectResults = (
  results: TimedResult[],
  taskDescriptionsMap: Record<string, TaskDescriptionWithChildren>,
) => Record<string, TimedResult[]>;

export const schedulingRuleIds = [
  'noIntroductionByRegularScheduling',
  'sameTaskDescriptionOfHigherScaleOnDifferentSession',
  'learnChildrenAfterParents',
  'prioritizeLearningStates',
  'injectIntroductionsForNewSubjects',
  'prioritizeByRelevance',
  'learnLinkedDescriptionsTogether',
  'learnCategoriesTogether',
  'prioritizeByComplexity',
  'computeMasteryWithResultsOfChildren',
] as const;

export type SchedulingRuleId = (typeof schedulingRuleIds)[number];

export type EvaluationFunction = (props: {
  scheduled: TaskDescriptionWithStatistics[];
  all: TaskDescriptionWithStatistics[];
}) => number;

export interface SchedulingRule {
  id: SchedulingRuleId;
  selectResults?: SelectResults;
  sortingFunctionCreator?: SortingFunctionCreator;
  filterFunctionCreator?: FilterFunctionCreator;
  injectionFunctionCreator?: InjectionFunctionCreator;
  hasLessPriorityThan?: SchedulingRuleId[];
  maximizeTowards1?: Record<string, EvaluationFunction>;
  keep0?: Record<string, EvaluationFunction>;
}

export type TaskDescriptionWithChildren<
  TD extends TaskDescription = TaskDescription,
> = TD & {
  children: string[];
  ancestors: string[];
};

export interface EvaluationValues {
  maximizeTowards1: [string, number][];
  keep0: [string, number][];
}
