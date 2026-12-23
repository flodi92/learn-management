import {
  OverviewAggregatedStatisticsItem,
  OverviewTaskDescriptionStatisticsItem,
  SelectionState,
} from '../overview.model';

import { LearningState } from '../../model';
import { isNotUndefined } from '../../utils';

const determineSelectionState = (
  numberOfItems: number,
  numberOfSelectedItems: number,
  groupSelection: boolean | undefined,
): SelectionState => {
  if (groupSelection === false) return 'explicitUnselection';
  if (numberOfSelectedItems === 0) {
    return groupSelection === true
      ? 'explicitSelectionUnselections'
      : 'implicitNoSelection';
  }
  if (numberOfSelectedItems < numberOfItems) {
    return groupSelection === true
      ? 'explicitSelectionUnselections'
      : 'implicitSelection';
  }
  return groupSelection === true
    ? 'explicitSelection'
    : 'implicitFullSelection';
};

// A group counts as learning as soon as any item is learning or it mixes learned and notLearned items.
export const determineAggregatedLearningState = ({
  learningForRepeat,
  learning,
  forRepeat,
  learned,
  notLearned,
}: Record<LearningState, number>): LearningState => {
  if (learningForRepeat > 0) return 'learningForRepeat';
  if (learning > 0) return 'learning';
  if (forRepeat > 0) return 'forRepeat';
  if (learned > 0) return notLearned > 0 ? 'learning' : 'learned';
  return 'notLearned';
};

export const computeAggregatedStatistics = (
  statisticsItems: OverviewTaskDescriptionStatisticsItem[],
  selectedIds: string[],
  groupSelection: boolean | undefined,
): OverviewAggregatedStatisticsItem => {
  const selectedItems = statisticsItems.filter((item) =>
    selectedIds.includes(item.id),
  );
  const selected = selectedItems.length;
  const selectedByLearningState = {
    notLearned: 0,
    learningForRepeat: 0,
    learning: 0,
    learned: 0,
    forRepeat: 0,
  };
  selectedItems.forEach(
    (item) => selectedByLearningState[item.learningState]++,
  );

  const trainedBefore = statisticsItems
    .map((item) => item.lastRepetitionBefore)
    .filter(Number.isFinite);
  const lastRepetitionBefore = trainedBefore.length
    ? Math.min(...trainedBefore)
    : undefined;

  const learningStatesCounts = {
    notLearned: statisticsItems.filter(
      (item) => item.learningState === 'notLearned',
    ).length,
    learningForRepeat: statisticsItems.filter(
      (item) => item.learningState === 'learningForRepeat',
    ).length,
    learning: statisticsItems.filter(
      (item) => item.learningState === 'learning',
    ).length,
    learned: statisticsItems.filter((item) => item.learningState === 'learned')
      .length,
    forRepeat: statisticsItems.filter(
      (item) => item.learningState === 'forRepeat',
    ).length,
  };

  const pendingLearnedIn = statisticsItems
    .filter(
      (item) => item.learningState !== 'learned' && !item.isIntroduction,
    )
    .map((item) => item.learnedIn);

  return {
    lastRepetitionBefore,
    selected,
    selectedByLearningState,
    selectionState: determineSelectionState(
      statisticsItems.length,
      selected,
      groupSelection,
    ),
    learnedIn:
      pendingLearnedIn.length > 0 && pendingLearnedIn.every(isNotUndefined)
        ? Math.max(...pendingLearnedIn)
        : undefined,
    learningState: determineAggregatedLearningState(learningStatesCounts),
    ...learningStatesCounts,
  };
};
