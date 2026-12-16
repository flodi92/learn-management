import chalk from 'chalk';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OverviewRecursiveStatistics } from '../../../overview/overview.model';
import { statisticsExample } from '../../../overview/overview.utils/overview.computeStatistics.exampleData';
import { ConsoleDisplayStatistics } from './console.displayStatistics';
import {
  formatStatistics,
  formatStatisticsDetails,
} from '../console.displayStatisticsItem.utils/console.formatStatistics';
import { getStatisticsColor } from '../console.displayStatisticsItem.utils/console.getStatisticsColor';
import { sortChildren } from '../console.displayStatisticsItem.utils/console.sortChildren';
import { convertDayToTimestamp } from '../../../utils';
import { toRecursiveStatistics } from '../../../overview/overview.utils/overview.toRecursiveStatistics';

const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, '');

describe('ConsoleDisplayStatistics', () => {
  let output: string[];

  const press = (name: string) => {
    output = [];
    process.stdin.emit('keypress', undefined, { name });
  };

  // Everything below the help text and the empty separator line
  const view = () => output.slice(output.indexOf('') + 1).map(stripAnsi);

  beforeEach(() => {
    output = [];
    vi.spyOn(console, 'clear').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation((line = '') => {
      output.push(String(line));
    });
    new ConsoleDisplayStatistics(
      formatStatistics,
      formatStatisticsDetails,
      getStatisticsColor,
      sortChildren,
      undefined,
      undefined,
    ).display(statisticsExample);
  });

  afterEach(() => {
    process.stdin.emit('keypress', 'return', { name: 'return' });
    vi.restoreAllMocks();
  });

  it('shows only the first layer initially with the first child focused', () => {
    expect(view()).toEqual([
      '      not learned: 6, learning for repeat: 5, learning: 5, for repeat: 4, learned: 9, Σ 29, 1 day before',
      '  category statistics',
      '  > Mathematics:     not learned: 1, learning for repeat: 1, learning: 1, for repeat: 1, learned: 3, Σ 7, 1 day before',
      '    Physics:     1 4 1 1 3 Σ 10 2d',
      '    History:     2 3 1 1 2 Σ 9 1d',
      '    Chemistry:     2 3 2 1 1 Σ 9 1d',
    ]);
  });

  it('inserts root global statistics as an extra line below the root statistics', () => {
    process.stdin.emit('keypress', 'return', { name: 'return' });
    output = [];

    new ConsoleDisplayStatistics(
      formatStatistics,
      formatStatisticsDetails,
      getStatisticsColor,
      sortChildren,
      undefined,
      undefined,
    ).display(
      toRecursiveStatistics({
        defaultGroupType: 'category',
        statistics: {
          lastRepetitionBefore: convertDayToTimestamp(1),
          selected: 1,
          selectedByLearningState: {
            notLearned: 1,
            learningForRepeat: 0,
            learning: 0,
            learned: 0,
            forRepeat: 0,
          },
          globalStatistics: {
            maximizeTowards1: [['scheduledOfLearning', 0.25]],
            keep0: [['learnedScheduledOfScheduled', 0]],
          },
          selectionState: 'implicitSelection',
          learningState: 'notLearned',
          notLearned: 1,
          learningForRepeat: 0,
          learning: 0,
          learned: 0,
          forRepeat: 0,
        },
        children: {
          test: {
            defaultGroupType: 'taskDescription',
            statistics: {
              id: 'test',
              label: 'test',
              mastery: 0,
              numberOfRepetitions: 0,
              lastRepetitionBefore: Infinity,
              learningState: 'notLearned',
              examinations: [],
              halfTimeDays: Infinity,
            },
          },
        },
      }),
    );

    expect(view()[1]).toContain('scheduled of learning: 25%');
    expect(view()[1]).toContain('learned scheduled of scheduled: 0%');
    expect(view()[2]).toBe('  category statistics');
  });

  it('exits the process on Ctrl+C', () => {
    const exit = vi
      .spyOn(process, 'exit')
      .mockImplementation((() => undefined) as never);
    process.stdin.emit('keypress', '\u0003', { name: 'c', ctrl: true });
    expect(exit).toHaveBeenCalledWith(0);
  });

  it('explains the keys', () => {
    expect(output[0]).toContain('Write "m" to learn about possible commands.');
    output = [];
    process.stdin.emit('keypress', 'm', { name: 'm' });
    expect(output.slice(0, 4).join('\n')).toMatch(/↑\/↓.*\n.*→.*\n.*←.*\n.*q/);
  });

  it('ignores the keys of the development shortcuts', () => {
    expect(output.join('\n')).not.toContain('development');
    output = [];
    [...'dtndc3d'].forEach((character) =>
      process.stdin.emit('keypress', character, { name: character }),
    );
    expect(output).toEqual([]);
  });

  it('expands the focused child with the right arrow key and focuses its first child', () => {
    press('right');
    expect(view().slice(2)).toEqual([
      '    Mathematics:     1 1 1 1 3 Σ 7 1d',
      '      relevance statistics',
      '      > 1:     not learned: 0, learning for repeat: 2, learning: 0, for repeat: 0, learned: 2, Σ 4, 2 days before',
      '        3:     1 3 0 0 1 Σ 5 1d',
      '        2:     0 3 1 1 0 Σ 5 5d',
      '    Physics:     1 4 1 1 3 Σ 10 2d',
      '    History:     2 3 1 1 2 Σ 9 1d',
      '    Chemistry:     2 3 2 1 1 Σ 9 1d',
    ]);
  });

  it('indents all expanded lines deeper than the expanding line', () => {
    const indentationOf = (line: string) => line.search(/\S/);
    press('right');
    const lines = view();
    const trigger = lines.findIndex((line) => line.includes('Mathematics'));
    expect(lines[trigger + 1]).toMatch(/^ {6}\S/);
    const triggerIndentation = indentationOf(lines[trigger]);
    // child type and the three children of Mathematics
    lines.slice(trigger + 1, trigger + 5).forEach((line) => {
      expect(indentationOf(line.replace('>', ' '))).toBeGreaterThan(
        triggerIndentation,
      );
    });
  });

  it('moves the focus through the expansion with the down arrow key', () => {
    press('right');
    press('down');
    expect(view()).toContain(
      '      > 3:     not learned: 1, learning for repeat: 3, learning: 0, for repeat: 0, learned: 1, Σ 5, 1 day before',
    );
    expect(view()).toContain('    Mathematics:     1 1 1 1 3 Σ 7 1d');
  });

  it('shows the statistics of leaves without expanding them', () => {
    press('right');
    press('right');
    expect(view().slice(4, 8)).toEqual([
      '        1:     0 2 0 0 2 Σ 4 2d',
      '          task description statistics',
      '          > Fractions: learned (95%) 5x 2 days before, half time: 0.3 days',
      '            Solving equations: 90% 4x 3d ◒ 1d',
    ]);
  });

  it('does nothing on the right arrow key for a child without children and examinations', () => {
    press('right');
    press('right');
    press('down');
    // Space has no effect here, but renders the view again
    press('space');
    const before = view();
    press('right');
    press('space');
    expect(view()).toEqual(before);
    expect(view()).toContain(
      '          > Solving equations: learned (90%) 4x 3 days before, half time: 1 day',
    );
  });

  it('lists the examinations of a taskDescription with the right arrow key and focuses the first one', () => {
    press('right');
    press('right');
    press('right');
    expect(view().slice(5, 14)).toEqual([
      '          task description statistics',
      '            Fractions: 95% 5x 2d ◒ 0.3d',
      '            > 2 days before: correct',
      '              6 days before: incorrect, was confused with Solving equations',
      '              14 days before: correct',
      '              21 days before: correct',
      '              30 days before: incorrect',
      '            Solving equations: 90% 4x 3d ◒ 1d',
      '        3:     1 3 0 0 1 Σ 5 1d',
    ]);
  });

  it('colors correct examinations green and incorrect ones red', () => {
    const previousLevel = chalk.level;
    chalk.level = 1;
    try {
      press('right');
      press('right');
      press('right');
      const lines = output.slice(output.indexOf('') + 1);
      const colorOf = (text: string) =>
        lines
          .find((line) => line.includes(text))
          ?.match(/\u001b\[(\d+)m(?!.*\u001b\[\d+m.*days before)/)?.[1];
      expect(colorOf('2 days before: correct')).toBe('32');
      expect(colorOf('6 days before: incorrect')).toBe('31');
    } finally {
      chalk.level = previousLevel;
    }
  });

  it('moves the focus through the examinations and on to the next taskDescription with the down arrow key', () => {
    press('right');
    press('right');
    press('right');
    press('down');
    expect(view()).toContain(
      '            > 6 days before: incorrect, was confused with Solving equations',
    );
    for (let i = 0; i < 3; i++) press('down');
    expect(view()).toContain('            > 30 days before: incorrect');
    press('down');
    expect(view()).toContain(
      '          > Solving equations: learned (90%) 4x 3 days before, half time: 1 day',
    );
    press('up');
    expect(view()).toContain('            > 30 days before: incorrect');
  });

  it('does nothing on the right arrow key for an examination', () => {
    press('right');
    press('right');
    press('right');
    press('space');
    const before = view();
    press('right');
    press('space');
    expect(view()).toEqual(before);
  });

  it('closes the examinations and jumps to the taskDescription with the left arrow key', () => {
    press('right');
    press('right');
    press('right');
    press('down');
    press('left');
    expect(view().join('\n')).not.toContain('days before: ');
    expect(view()).toContain(
      '          > Fractions: learned (95%) 5x 2 days before, half time: 0.3 days',
    );
    expect(view()).toContain('          task description statistics');
  });

  it('shows the examinations of the focused taskDescription with full opacity', () => {
    const previousLevel = chalk.level;
    chalk.level = 1;
    try {
      const isDimmed = (line: string) =>
        /^\s*(?:\u001b\[33m> \u001b\[39m)?\u001b\[2m/.test(line);
      const dimmedExaminations = () =>
        output
          .slice(output.indexOf('') + 1)
          .filter((line) => line.includes('days before: '))
          .map(isDimmed);

      press('right');
      press('right');
      press('right');
      expect(dimmedExaminations()).toEqual([false, false, false, false, false]);

      // Back on the taskDescription the examinations stay visible, but are dimmed when a sibling is focused
      press('left');
      press('down');
      press('right');
      expect(dimmedExaminations()).toEqual([]);
    } finally {
      chalk.level = previousLevel;
    }
  });

  it('jumps to the parent and collapses it with the left arrow key', () => {
    const collapsed = view();
    press('right');
    expect(view()).not.toEqual(collapsed);
    press('down');
    press('left');
    expect(view()).toEqual(collapsed);
  });

  it('collapses only the expansion of the parent', () => {
    press('right');
    press('right');
    press('left');
    expect(view().slice(2, 6)).toEqual([
      '    Mathematics:     1 1 1 1 3 Σ 7 1d',
      '      relevance statistics',
      '      > 1:     not learned: 0, learning for repeat: 2, learning: 0, for repeat: 0, learned: 2, Σ 4, 2 days before',
      '        3:     1 3 0 0 1 Σ 5 1d',
    ]);
  });

  it('does nothing on the left arrow key in the first layer', () => {
    const before = view();
    press('left');
    press('down');
    expect(view()).toHaveLength(before.length);
    expect(view()).toContain(
      '  > Physics:     not learned: 1, learning for repeat: 4, learning: 1, for repeat: 1, learned: 3, Σ 10, 2 days before',
    );
  });

  it('keeps the focus within the bounds', () => {
    press('up');
    press('up');
    expect(view()[1]).toMatch(/^> category statistics/);
    press('down');
    expect(view()[2]).toMatch(/^ {2}> Mathematics: /);
    for (let i = 0; i < 10; i++) press('down');
    expect(view()[5]).toMatch(/^ {2}> Chemistry: /);
  });
});

const aggregated = {
  lastRepetitionBefore: convertDayToTimestamp(1),
  selected: 0,
  selectedByLearningState: {
    notLearned: 0,
    learningForRepeat: 0,
    learning: 0,
    learned: 0,
    forRepeat: 0,
  },
  selectionState: 'implicitNoSelection',
  notLearned: 1,
  learningForRepeat: 0,
  learning: 0,
  learned: 0,
  forRepeat: 0,
  learningState: 'notLearned',
} as const;

const leaf = (): OverviewRecursiveStatistics => ({
  statistics: aggregated,
  getChildren: () => undefined,
});

const mathStatistics: OverviewRecursiveStatistics = {
  statistics: aggregated,
  defaultGroupType: 'relevance',
  possibleGroupTypes: ['relevance'],
  getChildren: (groupType) =>
    groupType === 'relevance' ? { 1: leaf() } : undefined,
};

const groupedStatistics: OverviewRecursiveStatistics = {
  statistics: aggregated,
  defaultGroupType: 'category',
  possibleGroupTypes: ['category', 'relevance'],
  getChildren: (
    groupType,
  ): Record<string, OverviewRecursiveStatistics> | undefined =>
    groupType === 'category'
      ? { Math: mathStatistics }
      : groupType === 'relevance'
        ? { 5: leaf() }
        : undefined,
};

describe('ConsoleDisplayStatistics group types', () => {
  const press = (name: string) => {
    output = [];
    process.stdin.emit('keypress', undefined, { name });
  };
  let output: string[];
  const view = () => output.slice(output.indexOf('') + 1).map(stripAnsi);
  const toggleSelection = vi.fn();

  beforeEach(() => {
    output = [];
    toggleSelection.mockClear();
    vi.spyOn(console, 'clear').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation((line = '') => {
      output.push(String(line));
    });
    new ConsoleDisplayStatistics(
      formatStatistics,
      formatStatisticsDetails,
      getStatisticsColor,
      sortChildren,
      toggleSelection,
      () => ({}),
    ).display(groupedStatistics);
  });

  afterEach(() => {
    process.stdin.emit('keypress', 'return', { name: 'return' });
    vi.restoreAllMocks();
  });

  it('toggles the group type of the focused heading with left and right', () => {
    press('up');
    press('right');
    expect(view()[1]).toMatch(/^> relevance statistics/);
    expect(view()[2]).toMatch(/^ {4}5:/);
    press('right');
    expect(view()[1]).toMatch(/^> category statistics/);
    press('left');
    expect(view()[1]).toMatch(/^> relevance statistics/);
  });

  it('passes the full path to the selection', () => {
    press('right');
    press('up');
    expect(view()[3]).toMatch(/^ {4}> relevance statistics/);
    press('right');
    expect(view()[3]).toMatch(/^ {4}> relevance statistics/);
    press('down');
    press('space');
    expect(toggleSelection).toHaveBeenLastCalledWith([
      ['category', 'Math'],
      ['relevance', '1'],
    ]);
  });

  it('does not toggle anything with space on a heading', () => {
    press('up');
    press('space');
    expect(toggleSelection).not.toHaveBeenCalled();
  });
});

describe('ConsoleDisplayStatistics selection with space', () => {
  const press = (name: string, sequence?: string) =>
    process.stdin.emit('keypress', sequence, { name });

  beforeEach(() => {
    vi.spyOn(console, 'clear').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    process.stdin.emit('keypress', 'return', { name: 'return' });
    vi.restoreAllMocks();
  });

  it('toggles the focused taskDescription with its taskDescription path', () => {
    const toggleSelection = vi.fn();
    new ConsoleDisplayStatistics(
      formatStatistics,
      formatStatisticsDetails,
      getStatisticsColor,
      sortChildren,
      toggleSelection,
      () => ({}),
    ).display(statisticsExample);

    press('right');
    press('right');
    press('space', ' ');

    expect(toggleSelection).toHaveBeenCalledTimes(1);
    expect(toggleSelection).toHaveBeenCalledWith([
      ['taskDescription', 'Fractions'],
    ]);
  });

  it('does not select the examinations of a taskDescription', () => {
    const toggleSelection = vi.fn();
    new ConsoleDisplayStatistics(
      formatStatistics,
      formatStatisticsDetails,
      getStatisticsColor,
      sortChildren,
      toggleSelection,
      () => ({}),
    ).display(statisticsExample);
    press('right');
    press('right');
    press('right');
    // The focus is on the first examination
    press('space');
    press('down');
    press('space');

    expect(toggleSelection).not.toHaveBeenCalled();
  });
});
