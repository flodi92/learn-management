import { TaskDescriptionWithChildren } from './learnScheduler/learnScheduler.model';

export interface Task {
  taskDescriptionId: string;
}

export interface TaskDescription {
  id: string;
  parents?: string[];
  confusedWith?: string[];
  equalTo?: string[];
  subjects?: string[];
  categories?: string[];
  relevance?: number;
  complexity?: number;
  scale?: number;
  isIntroduction?: boolean;
}
export interface TaskDescriptionStatisticsItem {
  mastery: number;
  learningState: LearningState;
  lastMastery?: number;
  lastCorrectness?: number;
  lastRepetition?: number;
  numberOfRepetitions: number;
  halfTimeDays: number;
}

export type TaskDescriptionStatistics = Record<
  string,
  TaskDescriptionStatisticsItem
>;

export const learningStates = [
  'notLearned',
  'learningForRepeat',
  'learning',
  'forRepeat',
  'learned',
] as const;

export type LearningState = (typeof learningStates)[number];

export type CategoryAndRelevanceStatisticsItem = {
  category: string;
  relevance: number;
  all: number;
} & Record<LearningState, number>;
export type CategoryAndRelevanceStatistics = Record<
  CategoryAndRelevanceStatisticsItem['category'],
  Record<
    CategoryAndRelevanceStatisticsItem['relevance'],
    CategoryAndRelevanceStatisticsItem
  >
>;

export interface SaveDataBase {
  loadSaveData(): SaveData;
  saveData(saveData: SaveData): void;
}

export interface Result {
  id: string;
  correctness: number;
  wasConfusedWith?: string[];
}

export interface TimedResult extends Result {
  timestamp: number;
}

export type SaveData = TimedResult[];
export interface TaskDescriptionWithStatistics
  extends TaskDescriptionWithChildren, TaskDescriptionStatisticsItem {}
