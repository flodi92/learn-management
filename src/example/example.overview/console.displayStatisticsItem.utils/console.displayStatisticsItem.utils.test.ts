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
  mixColor,
  selectedColor,
  sumColor,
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

const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, '');

const aggregated: OverviewAggregatedStatisticsItem = {
  lastRepetitionBefore: convertDayToTimestamp(19),
  selected: 3,
  selectedByLearningState: {
    notLearned: 1,
    learningForRepeat: 0,
    learning: 2,
    learned: 0,
    forRepeat: 0,
  },
  selectionState: 'implicitSelection',
  notLearned: 6,
  learningForRepeat: 0,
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
  halfTimeDays: 0.33333,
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
  const { notLearned, learningForRepeat, learning, learned, forRepeat } =
    learningStateColors;
  const unfocusedSelection = (text: string) => unfocusedSelectionColor(text);

  // selected values of the fixture: 1/6, 0/0, 2/5, 0/4 (shown as 4), 0/9 (shown as 9), sum 3/24
  const italic = selectedColor;
  const counts = (isFocused: boolean) => {
    const label = (text: string) => (isFocused ? text : '');
    return [
      notLearned(`${label('not learned: ')}${italic('1')}/6`),
      learningForRepeat(`${label('learning for repeat: ')}0`),
      learning(`${label('learning: ')}${italic('2')}/5`),
      forRepeat(`${label('for repeat: ')}4`),
      learned(`${label('learned: ')}9`),
    ];
  };
  // chalk.level is only set in beforeAll, so the colors are applied lazily
  const sum = (isFocused = false) =>
    sumColor(
      isFocused ? `Σ ${italic('3 selected')} of 24,` : `Σ ${italic('3')}/24`,
    );

  it('shows only the colored numbers of aggregated statistics, the last repetition last', () => {
    const [a, b, c, d, e] = counts(false);
    expect(formatStatistics(aggregated, false)).toBe(
      `${unfocusedSelection('[*]')} ${a} ${b} ${c} ${d} ${e} ${sum()} 19d`,
    );
  });

  it('adds the labels and commas to aggregated statistics when focused, coloring them like their numbers', () => {
    const [a, b, c, d, e] = counts(true);
    expect(formatStatistics(aggregated, true)).toBe(
      `[*] ${a}${notLearned(',')} ${b}${learningForRepeat(',')} ${c}${learning(',')} ${d}${forRepeat(',')} ${e}${learned(',')} ${sum(true)} 19 days before`,
    );
  });

  it('shows no selected number of a learning state without selected taskDescriptions', () => {
    const unselected = {
      ...aggregated,
      selected: 0,
      selectedByLearningState: {
        notLearned: 0,
        learningForRepeat: 0,
        learning: 0,
        learned: 0,
        forRepeat: 0,
      },
    };
    expect(formatStatistics(unselected, false)).toBe(
      `${unfocusedSelection('[*]')} ${notLearned('6')} ${learningForRepeat('0')} ${learning('5')} ${forRepeat('4')} ${learned('9')} ${sumColor('Σ 24')} 19d`,
    );
  });

  it('shows "never trained" if there is no last repetition', () => {
    const untrained = {
      ...aggregated,
      lastRepetitionBefore: undefined,
    };
    const [a, b, c, d, e] = counts(false);
    expect(formatStatistics(untrained, false)).toBe(
      `${unfocusedSelection('[*]')} ${a} ${b} ${c} ${d} ${e} ${sum()}`,
    );
    expect(formatStatistics(untrained, true)).toMatch(/ never trained$/);
  });

  it('shows in how many days aggregated statistics are predicted to be learned', () => {
    const predicted = {
      ...aggregated,
      learnedIn: convertDayToTimestamp(30),
    };
    expect(formatStatistics(predicted, false)).toMatch(/ 19d in 30d$/);
    expect(formatStatistics(predicted, true)).toMatch(
      / 19 days before, learned in 30 days$/,
    );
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
      ).split(` ${counts(true)[0]}`);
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
      `${forRepeat('95%')} 5x 2d ◒ 0.3d`,
    );
  });

  it('shows learning state, mastery and repetitions of a taskDescription when focused', () => {
    expect(formatStatistics(taskDescription, true)).toBe(
      `${forRepeat('for repeat (95%)')} 5x 2 days before, half time: 0.3 days, last mastery: 50%, last correctness: undefined`,
    );
  });

  it('shows in how many days a taskDescription is predicted to be learned', () => {
    const predicted = {
      ...taskDescription,
      learnedIn: convertDayToTimestamp(30),
    };
    expect(formatStatistics(predicted, false)).toBe(
      `${forRepeat('95%')} 5x 2d ◒ 0.3d in 30d`,
    );
    expect(formatStatistics(predicted, true)).toBe(
      `${forRepeat('for repeat (95%)')} 5x 2 days before, half time: 0.3 days, learned in 30 days, last mastery: 50%, last correctness: undefined`,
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
      correctExaminationColor('21 hours before: correct'),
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

  it('shows the result taskDescription id when it differs from the grouped taskDescription id', () => {
    const [correct] = formatStatisticsDetails({
      ...taskDescription,
      id: '/xyz/',
      label: '/xyz/',
      examinations: [
        {
          examinedBefore: convertDayToTimestamp(1),
          correctness: 1,
          wasConfusedWith: [],
          result: { id: '/^xyz$/', timestamp: 0, correctness: 1 },
        },
      ],
    });
    expect(correct).toBe(chalk.green('1 day before: correct by /^xyz$/'));
  });

  it('shows no details for a taskDescription without examinations or aggregated statistics', () => {
    expect(formatStatisticsDetails(taskDescription)).toEqual([]);
    expect(formatStatisticsDetails(aggregated)).toEqual([]);
  });

  it('shows global evaluation statistics in one root-only line', () => {
    const [line] = formatStatisticsDetails({
      ...aggregated,
      globalStatistics: {
        maximizeTowards1: [
          ['scheduledOfLearning', 0],
          ['scheduledForRepeatOfAllForRepeat', 0.5],
          ['learningOfScheduled', 1.25],
        ],
        keep0: [
          ['learnedScheduledOfScheduled', 0],
          ['customKeep0Statistic', 0.1],
        ],
      },
    });

    expect(stripAnsi(line)).toBe(
      'scheduled of learning: 0%, scheduled for repeat of all for repeat: 50%, learning of scheduled: 125%,  learned scheduled of scheduled: 0%, custom keep0 statistic: 10%',
    );
  });

  it('colors maximizeTowards1 and keep0 percentages by their rules', () => {
    const previousLevel = chalk.level;
    chalk.level = 3;
    try {
      const [line] = formatStatisticsDetails({
        ...aggregated,
        globalStatistics: {
          maximizeTowards1: [
            ['minValue', 0],
            ['middleValue', 0.5],
            ['maxValue', 1.2],
          ],
          keep0: [
            ['perfectKeep0', 0],
            ['failedKeep0', 0.3],
          ],
        },
      });

      expect(line).toContain(mixColor(0)('min value: 0%, '));
      expect(line).toContain(mixColor(0.5)('middle value: 50%, '));
      expect(line).toContain(mixColor(1.2)('max value: 120%, '));
      expect(line).toContain(mixColor(1)('perfect keep0: 0%, '));
      expect(line).toContain(mixColor(0)('failed keep0: 30%'));
    } finally {
      chalk.level = previousLevel;
    }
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
      selectedByLearningState: {
        notLearned: 0,
        learningForRepeat: 0,
        learning: 0,
        learned: 0,
        forRepeat: 0,
      },
      selectionState: 'implicitNoSelection',
      notLearned: counts[0],
      learningForRepeat: 0,
      learning: counts[1],
      learned: counts[2],
      forRepeat: counts[3],
      learningState: determineAggregatedLearningState({
        notLearned: counts[0],
        learningForRepeat: 0,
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
