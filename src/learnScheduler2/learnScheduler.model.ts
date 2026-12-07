import { TaskDescription, LearningState } from '../model';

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

export type FilterFunction = (
  priorization: TaskDescriptionWithStatistics[],
) => TaskDescriptionWithStatistics[];

export type SchedulingState =
  'toFewScheduled' | 'toMuchScheduled' | 'enoughScheduled';

export interface TaskDescriptionWithStatistics extends TaskDescription {
  mastery: number;
  learningState: LearningState;
}
