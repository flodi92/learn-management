import { describe, expect, it } from 'vitest';
import { OverviewTaskDescriptionStatisticsItem } from '../overview.model';
import {
  computeAggregatedStatistics,
  determineAggregatedLearningState,
} from './overview.computeAggregatedStatistics';
import { convertDayToTimestamp } from '../../utils';

const createItem = (id: string): OverviewTaskDescriptionStatisticsItem => ({
  id,
  label: id,
  mastery: 0.5,
  lastRepetitionBefore: convertDayToTimestamp(1),
  numberOfRepetitions: 1,
  learningState: 'learning',
  lastMastery: 0.5,
  lastCorrectness: 0.5,
  halfTimeDays: 3,
  examinations: [],
});

const items = ['a', 'b', 'c'].map(createItem);

describe('computeAggregatedStatistics', () => {
  it.each([
    [[], undefined, 'implicitNoSelection'],
    [['a'], undefined, 'implicitSelection'],
    [['a', 'b', 'c'], undefined, 'implicitFullSelection'],
    [[], true, 'explicitSelectionUnselections'],
    [['a'], true, 'explicitSelectionUnselections'],
    [['a', 'b', 'c'], true, 'explicitSelection'],
    [[], false, 'explicitUnselection'],
  ] as const)(
    'derives the selection state from selected ids %j and group selection %s as %s',
    (selectedIds, groupSelection, selectionState) => {
      expect(
        computeAggregatedStatistics(items, [...selectedIds], groupSelection)
          .selectionState,
      ).toBe(selectionState);
    },
  );

  it('counts only the selected ids that belong to the items', () => {
    const statistics = computeAggregatedStatistics(
      items,
      ['a', 'other'],
      undefined,
    );
    expect(statistics.selected).toBe(1);
    expect(statistics.selectionState).toBe('implicitSelection');
  });

  it('counts the selected ids per learning state', () => {
    const mixed = [
      { ...createItem('a'), learningState: 'learned' as const },
      { ...createItem('b'), learningState: 'learned' as const },
      createItem('c'),
    ];
    const statistics = computeAggregatedStatistics(
      mixed,
      ['a', 'c'],
      undefined,
    );
    expect(statistics.selected).toBe(2);
    expect(statistics.selectedByLearningState).toEqual({
      notLearned: 0,
      learningForRepeat: 0,
      learning: 1,
      learned: 1,
      forRepeat: 0,
    });
  });

  it('takes the minimum last repetition of the trained items', () => {
    const trained = [
      { ...createItem('a'), lastRepetitionBefore: convertDayToTimestamp(5) },
      { ...createItem('b'), lastRepetitionBefore: Infinity },
      { ...createItem('c'), lastRepetitionBefore: convertDayToTimestamp(2) },
    ];
    expect(
      computeAggregatedStatistics(trained, [], undefined).lastRepetitionBefore,
    ).toBe(convertDayToTimestamp(2));
  });

  it.each([[[]], [[{ lastRepetitionBefore: Infinity }]]])(
    'leaves the last repetition undefined if no item has been trained',
    (untrained) => {
      const untrainedItems = untrained.map((item) => ({
        ...createItem('a'),
        ...item,
      }));
      expect(
        computeAggregatedStatistics(untrainedItems, [], undefined)
          .lastRepetitionBefore,
      ).toBeUndefined();
    },
  );

  it('takes the latest prediction of the items still to be learned', () => {
    const predicted = [
      { ...createItem('a'), learnedIn: convertDayToTimestamp(5) },
      { ...createItem('b'), learnedIn: convertDayToTimestamp(9) },
      { ...createItem('c'), learningState: 'learned' as const },
      { ...createItem('d'), isIntroduction: true },
    ];
    expect(
      computeAggregatedStatistics(predicted, [], undefined).learnedIn,
    ).toBe(convertDayToTimestamp(9));
  });

  it.each([
    ['there are no items', []],
    ['all items are learned', [{ learningState: 'learned' as const }]],
    [
      'an item has no prediction',
      [{ learnedIn: convertDayToTimestamp(5) }, {}],
    ],
  ])('leaves learned in undefined if %s', (_, overrides) => {
    const unpredicted = overrides.map((item) => ({
      ...createItem('a'),
      ...item,
    }));
    expect(
      computeAggregatedStatistics(unpredicted, [], undefined).learnedIn,
    ).toBeUndefined();
  });
});

describe('determineAggregatedLearningState', () => {
  it.each([
    [
      {
        notLearned: 2,
        learningForRepeat: 0,
        learning: 1,
        learned: 3,
        forRepeat: 1,
      },
      'learning',
    ],
    [
      {
        notLearned: 2,
        learningForRepeat: 0,
        learning: 0,
        learned: 3,
        forRepeat: 1,
      },
      'forRepeat',
    ],
    [
      {
        notLearned: 2,
        learningForRepeat: 0,
        learning: 0,
        learned: 3,
        forRepeat: 0,
      },
      'learning',
    ],
    [
      {
        notLearned: 0,
        learningForRepeat: 0,
        learning: 0,
        learned: 3,
        forRepeat: 0,
      },
      'learned',
    ],
    [
      {
        notLearned: 2,
        learningForRepeat: 0,
        learning: 0,
        learned: 0,
        forRepeat: 0,
      },
      'notLearned',
    ],
    [
      {
        notLearned: 0,
        learningForRepeat: 0,
        learning: 0,
        learned: 0,
        forRepeat: 0,
      },
      'notLearned',
    ],
    [
      {
        notLearned: 0,
        learningForRepeat: 1,
        learning: 0,
        learned: 3,
        forRepeat: 0,
      },
      'learningForRepeat',
    ],
  ] as const)('derives the state from the counts %j as %s', (counts, state) => {
    expect(determineAggregatedLearningState(counts)).toBe(state);
  });

  it('is part of the computed statistics', () => {
    expect(
      computeAggregatedStatistics(items, [], undefined).learningState,
    ).toBe('learning');
  });
});
