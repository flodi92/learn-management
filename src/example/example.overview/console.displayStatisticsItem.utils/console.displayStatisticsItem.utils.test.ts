import chalk from 'chalk';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  OverviewAggregatedStatisticsItem,
  OverviewRecursiveStatistics,
  OverviewTaskDescriptionStatisticsItem,
  SelectionState,
} from '../../../overview/overview.model';
import {
  correctExaminationColor,
  incorrectExaminationColor,
  learningStateColors,
  selectedColor,
  selectionHighlightColor,
  unfocusedSelectionColor,
} from '../console.constants';
import {
  camelCaseToWords,
  formatStatistics,
  isCamelCaseKey,
  formatStatisticsDetails,
  isOverviewTaskDescriptionStatisticsItem,
} from './console.formatStatistics';
import { getStatisticsColor } from './console.getStatisticsColor';
import { determineAggregatedLearningState } from '../../../overview/overview.utils/overview.computeAggregatedStatistics';
import { sortChildren } from './console.sortChildren';
import { convertDayToTimestamp } from '../../../utils';

beforeAll(() => {
  chalk.level = 1;
});

const aggregated: OverviewAggregatedStatisticsItem = {
  lastRepetitionBefore: convertDayToTimestamp(19),
  selected: 3,
  selectionState: 'implicitSelection',
  notLearned: 6,
  learning: 5,
  learned: 9,
  forRepeat: 4,
  learningState: 'learning',
};

const taskDescription: OverviewTaskDescriptionStatisticsItem = {
  id: 'Fractions',
  label: 'Fractions',
  mastery: 0.95,
  lastRepetitionBefore: convertDayToTimestamp(2),
  numberOfRepetitions: 5,
  learningState: 'forRepeat',
  lastMastery: 0.5,
  lastCorrectness: undefined,
  examinations: [],
};

describe('camelCaseToWords', () => {
  it('separates the words of a camel case text', () => {
    expect(camelCaseToWords('notLearned')).toBe('not learned');
    expect(camelCaseToWords('lastRepetitionBefore')).toBe(
      'last repetition before',
    );
    expect(camelCaseToWords('mastery')).toBe('mastery');
  });

  it('keeps a text that is not a camel case key unchanged', () => {
    expect(camelCaseToWords('Fractions')).toBe('Fractions');
    expect(camelCaseToWords('Not Learned')).toBe('Not Learned');
    expect(camelCaseToWords('not-learned')).toBe('not-learned');
    expect(camelCaseToWords('1stRepetition')).toBe('1stRepetition');
    expect(camelCaseToWords('')).toBe('');
  });
});

describe('isCamelCaseKey', () => {
  it('accepts keys starting with a lower case letter', () => {
    expect(isCamelCaseKey('mastery')).toBe(true);
    expect(isCamelCaseKey('lastRepetitionBefore')).toBe(true);
    expect(isCamelCaseKey('level2Count')).toBe(true);
  });

  it('rejects everything else', () => {
    expect(isCamelCaseKey('Fractions')).toBe(false);
    expect(isCamelCaseKey('not learned')).toBe(false);
    expect(isCamelCaseKey('not-learned')).toBe(false);
    expect(isCamelCaseKey('1stRepetition')).toBe(false);
    expect(isCamelCaseKey('')).toBe(false);
  });
});

describe('isOverviewTaskDescriptionStatisticsItem', () => {
  it('distinguishes taskDescription from aggregated statistics', () => {
    expect(isOverviewTaskDescriptionStatisticsItem(taskDescription)).toBe(true);
    expect(isOverviewTaskDescriptionStatisticsItem(aggregated)).toBe(false);
  });
});

describe('formatStatistics', () => {
  const { notLearned, learning, learned, forRepeat } = learningStateColors;
  const unfocusedSelection = (text: string) => unfocusedSelectionColor(text);

  const selected = (): string => selectedColor('3');

  it('shows only the colored numbers of aggregated statistics, the last repetition last', () => {
    expect(formatStatistics(aggregated, false)).toBe(
      `${unfocusedSelection('[*]')} ${selected()} of ${notLearned('6')} ${learning('5')} ${learned('9')} ${forRepeat('4')} | 19d`,
    );
  });

  it('adds the labels to aggregated statistics when focused, coloring them like their numbers', () => {
    expect(formatStatistics(aggregated, true)).toBe(
      `[*] ${selectedColor('selected: ')}${selected()} of ${notLearned('not learned: 6')}, ${learning('learning: 5')}, ${learned('learned: 9')}, ${forRepeat('for repeat: 4')} | 19 days before`,
    );
  });

  it('shows "never trained" if there is no last repetition', () => {
    const untrained = {
      ...aggregated,
      lastRepetitionBefore: undefined,
    };
    expect(formatStatistics(untrained, false)).toBe(
      `${unfocusedSelection('[*]')} ${selected()} of ${notLearned('6')} ${learning('5')} ${learned('9')} ${forRepeat('4')}`,
    );
    expect(formatStatistics(untrained, true)).toMatch(/ \| never trained$/);
  });

  it.each([
    ['implicitNoSelection', '   ', false],
    ['implicitSelection', '[*]', false],
    ['implicitFullSelection', '[*]', true],
    ['explicitSelectionUnselections', '[+]', false],
    ['explicitSelection', '[+]', true],
    ['explicitUnselection', '[-]', true],
  ] as const)(
    'shows the selection state %s as "%s" (highlighted: %s) when focused',
    (selectionState, text, isHighlighted) => {
      const [indicator] = formatStatistics(
        { ...aggregated, selectionState },
        true,
      ).split(` ${selectedColor('selected: ')}`);
      expect(indicator).toBe(
        isHighlighted ? selectionHighlightColor(text) : text,
      );
    },
  );

  it('colors the selection state text gray when not focused but keeps the highlight', () => {
    const format = (selectionState: SelectionState) =>
      formatStatistics({ ...aggregated, selectionState }, false).split(' ')[0];
    expect(format('explicitSelection')).toBe(
      unfocusedSelectionColor(selectionHighlightColor('[+]')),
    );
    expect(format('explicitSelectionUnselections')).toBe(
      unfocusedSelectionColor('[+]'),
    );
  });

  it('shows only the colored mastery of a taskDescription when not focused', () => {
    expect(formatStatistics(taskDescription, false)).toBe(
      `${forRepeat('95%')} 2d`,
    );
  });

  it('shows learning state, mastery and repetitions of a taskDescription when focused', () => {
    expect(formatStatistics(taskDescription, true)).toBe(
      `${forRepeat('for repeat (95%)')} 5x 2 days before, last mastery: 0.5, last correctness: undefined`,
    );
  });

  it('does not show an infinite number of days of a taskDescription', () => {
    const neverRepeated = {
      ...taskDescription,
      lastRepetitionBefore: Infinity,
      numberOfRepetitions: 0,
    };
    expect(formatStatistics(neverRepeated, true)).not.toContain('Infinity');
    expect(formatStatistics(neverRepeated, true)).toContain('0x');
  });
});

describe('formatStatisticsDetails', () => {
  it('shows one line per examination of a taskDescription, correct ones green and incorrect ones red', () => {
    expect(
      formatStatisticsDetails({
        ...taskDescription,
        examinations: [
          {
            examinedBefore: convertDayToTimestamp(0.8803214467588987),
            correctness: 1,
            wasConfusedWith: [],
          },
          {
            examinedBefore: convertDayToTimestamp(2),
            correctness: 0,
            wasConfusedWith: ['/xyz$/'],
          },
          {
            examinedBefore: convertDayToTimestamp(3),
            correctness: 0,
            wasConfusedWith: ['/xyz/', '/^xyz/'],
          },
        ],
      }),
    ).toEqual([
      correctExaminationColor('1 day before: correct'),
      incorrectExaminationColor(
        '2 days before: incorrect, was confused with /xyz$/',
      ),
      incorrectExaminationColor(
        '3 days before: incorrect, was confused with /xyz/, /^xyz/',
      ),
    ]);
  });

  it('colors the examinations green and red', () => {
    const [correct, incorrect] = formatStatisticsDetails({
      ...taskDescription,
      examinations: [
        {
          examinedBefore: convertDayToTimestamp(1),
          correctness: 1,
          wasConfusedWith: [],
        },
        {
          examinedBefore: convertDayToTimestamp(2),
          correctness: 0,
          wasConfusedWith: [],
        },
      ],
    });
    expect(correct).toBe(chalk.green('1 day before: correct'));
    expect(incorrect).toBe(chalk.red('2 days before: incorrect'));
  });

  it('shows no details for a taskDescription without examinations or aggregated statistics', () => {
    expect(formatStatisticsDetails(taskDescription)).toEqual([]);
    expect(formatStatisticsDetails(aggregated)).toEqual([]);
  });

  it('does not repeat the examinations in the focused statistics of a taskDescription', () => {
    expect(
      formatStatistics(
        {
          ...taskDescription,
          examinations: [
            {
              examinedBefore: convertDayToTimestamp(1),
              correctness: 1,
              wasConfusedWith: [],
            },
          ],
        },
        true,
      ),
    ).not.toContain('examinations');
  });
});

describe('getStatisticsColor', () => {
  it('uses the color of the learning state for a taskDescription', () => {
    expect(getStatisticsColor(taskDescription)('x')).toBe(
      learningStateColors.forRepeat('x'),
    );
  });

  it('uses the color of the learning state for aggregated statistics', () => {
    expect(getStatisticsColor(aggregated)('x')).toBe(
      learningStateColors.learning('x'),
    );
    expect(
      getStatisticsColor({ ...aggregated, learningState: 'forRepeat' })('x'),
    ).toBe(learningStateColors.forRepeat('x'));
  });
});

describe('sortChildren', () => {
  const aggregatedChild = (
    counts: [number, number, number, number],
  ): OverviewRecursiveStatistics => ({
    statistics: {
      lastRepetitionBefore: convertDayToTimestamp(0),
      selected: 0,
      selectionState: 'implicitNoSelection',
      notLearned: counts[0],
      learning: counts[1],
      learned: counts[2],
      forRepeat: counts[3],
      learningState: determineAggregatedLearningState({
        notLearned: counts[0],
        learning: counts[1],
        learned: counts[2],
        forRepeat: counts[3],
      }),
    },
    getChildren: () => undefined,
  });
  const taskDescriptionChild = (
    mastery: number,
  ): OverviewRecursiveStatistics => ({
    statistics: { ...taskDescription, mastery },
    getChildren: () => undefined,
  });
  const sortedKeys = (children: Record<string, OverviewRecursiveStatistics>) =>
    sortChildren(Object.entries(children)).map(([key]) => key);

  it('sorts aggregated statistics by the relative learned numbers first', () => {
    expect(
      sortedKeys({
        // 1/10 learned
        low: aggregatedChild([0, 0, 1, 9]),
        // 2/4 learned although fewer absolute numbers than "high"
        high: aggregatedChild([1, 1, 2, 0]),
        // 4/20 learned
        middle: aggregatedChild([4, 4, 4, 8]),
      }),
    ).toEqual(['high', 'middle', 'low']);
  });

  it('sorts by the relative learning numbers and then the fewest not learned', () => {
    // All have the same share of learned (1/4)
    expect(
      sortedKeys({
        a: aggregatedChild([2, 1, 1, 0]),
        b: aggregatedChild([0, 1, 1, 2]),
        c: aggregatedChild([1, 2, 1, 0]),
        d: aggregatedChild([0, 2, 1, 1]),
      }),
    ).toEqual(['d', 'c', 'b', 'a']);
  });

  it('handles aggregated statistics without any numbers', () => {
    expect(
      sortedKeys({
        empty: aggregatedChild([0, 0, 0, 0]),
        learned: aggregatedChild([0, 0, 1, 0]),
      }),
    ).toEqual(['learned', 'empty']);
  });

  it('sorts taskDescriptions by the highest mastery first', () => {
    expect(
      sortedKeys({
        a: taskDescriptionChild(0.2),
        b: taskDescriptionChild(0.9),
        c: taskDescriptionChild(0.5),
      }),
    ).toEqual(['b', 'c', 'a']);
  });
});
