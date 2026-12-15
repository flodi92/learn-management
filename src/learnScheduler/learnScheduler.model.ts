import {
  TaskDescription,
  TaskDescriptionStatisticsItem,
  TimedResult,
} from '../model';

export interface Priorization {
  scheduled: TaskDescriptionWithStatistics[];
  canBeScheduled: TaskDescriptionWithStatistics[];
  all: TaskDescriptionWithStatistics[];
}

export type SortingFunctionCreator = (
  priorization: Priorization,
) => (
  a: TaskDescriptionWithStatistics,
  b: TaskDescriptionWithStatistics,
) => number;

export type SchedulingState =
  'toFewScheduled' | 'toMuchScheduled' | 'enoughScheduled';

export interface TaskDescriptionWithStatistics
  extends TaskDescription, TaskDescriptionStatisticsItem {}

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
  taskDescriptionsMap: Record<string, TaskDescription>,
) => Record<string, TimedResult[]>;

export const schedulingRuleIds = [
  'noInstructionForKnownSubjects',
  'learnParentsAfterChildren',
  'prioritizeLearningStates',
  'instructionFirst',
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
  hasLessPriorityThan?: SchedulingRuleId[];
  maximizeTowards1?: Record<string, EvaluationFunction>;
  keep0?: Record<string, EvaluationFunction>;
}
export interface TaskDescriptionWithChildren extends TaskDescription {
  children: string[];
}
