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
