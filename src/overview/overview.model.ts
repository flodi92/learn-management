import {
  LearningState,
  TaskDescriptionStatisticsItem,
  TimedResult,
} from '../model';
import { OverviewDevelopment } from './overview.development.model';
import {
  GroupTypeOrTaskDescription,
  OverviewRecursiveUndeterminedStatistics,
} from './overview.utils/overview.computeStatistics.model';
import type { EvaluationValues } from '../learnScheduler/computeEvaluationValues';

export interface OverviewExamination {
  examinedBefore: number;
  correctness: number;
  // The labels of the taskDescriptions, not their ids.
  wasConfusedWith: string[];
  result?: TimedResult;
}

export interface OverviewTaskDescriptionStatisticsItem extends Omit<
  TaskDescriptionStatisticsItem,
  'lastRepetition'
> {
  id: string;
  label: string;
  lastRepetitionBefore: number;
  learningState: LearningState;
  // All examinations counted in numberOfRepetitions, the most recent first.
  examinations: OverviewExamination[];
  halfTimeDays: number;
}

export type SelectionState =
  | 'implicitNoSelection'
  | 'implicitSelection'
  | 'implicitFullSelection'
  | 'explicitSelectionUnselections'
  | 'explicitSelection'
  | 'explicitUnselection';

export type OverviewAggregatedStatisticsItem = {
  lastRepetitionBefore?: number;
  // Number of selected taskDescriptions in total and per learning state.
  selected: number;
  selectedByLearningState: Record<LearningState, number>;
  globalStatistics?: EvaluationValues;
  selectionState: SelectionState;
  learningState: LearningState;
} & Record<LearningState, number>;

export type OverviewStatistics =
  OverviewTaskDescriptionStatisticsItem | OverviewAggregatedStatisticsItem;

export type OverviewRecursiveStatistics =
  OverviewRecursiveUndeterminedStatistics<
    OverviewStatistics,
    GroupTypeOrTaskDescription<OverviewGroupType>
  >;

export type OverviewGroupType =
  | 'relevance'
  | 'category'
  | 'subject'
  | 'complexity'
  | 'learningState'
  | 'selectionState';

export type OverviewGroupTypeOrTaskDescription =
  GroupTypeOrTaskDescription<OverviewGroupType>;

export type OverviewSelectionPath = [
  OverviewGroupTypeOrTaskDescription,
  string | number,
][];

export type OverviewSelectionKey =
  `[["${OverviewGroupTypeOrTaskDescription}",${string}`;

export type OverviewGroupSelection = Partial<
  Record<OverviewSelectionKey, boolean>
>;

export type OverviewTaskDescriptionSelection = Partial<Record<string, true>>;

export type DisplayComputedStatistics = (
  statistics: OverviewRecursiveStatistics,
  toggleSelection: (path: OverviewSelectionPath) => void,
  taskDescriptionSelection: () => OverviewTaskDescriptionSelection,
  development?: OverviewDevelopment,
) => Promise<void>;

export type CreateComputedStatistics = (
  getSelectedIds: () => string[],
  getGroupSelection: () => OverviewGroupSelection,
) => OverviewRecursiveStatistics;
