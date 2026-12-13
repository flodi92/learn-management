import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OverviewStatisticsTree } from '../../../overview/overview.utils/overview.toRecursiveStatistics.model';
import { toRecursiveStatistics } from '../../../overview/overview.utils/overview.toRecursiveStatistics';
import { ConsoleDisplayStatistics } from './console.displayStatistics';
import { numberOfInitiallyShownChildren } from '../console.constants';
import {
  formatStatistics,
  formatStatisticsDetails,
} from '../console.displayStatisticsItem.utils/console.formatStatistics';
import { getStatisticsColor } from '../console.displayStatisticsItem.utils/console.getStatisticsColor';
import { sortChildren } from '../console.displayStatisticsItem.utils/console.sortChildren';
import { convertDayToTimestamp } from '../../../utils';

const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, '');

// Children are named "taskDescription 01", "taskDescription 02", ... and sorted by their decreasing mastery
const createStatisticsTree = (
  numberOfChildren: number,
): OverviewStatisticsTree => ({
  defaultGroupType: 'taskDescription',
  statistics: {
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
    notLearned: numberOfChildren,
    learningForRepeat: 0,
    learning: 0,
    learned: 0,
    forRepeat: 0,
    learningState: 'notLearned',
  },
  children: Object.fromEntries(
    Array.from({ length: numberOfChildren }, (_, index) => {
      const label = `taskDescription ${String(index + 1).padStart(2, '0')}`;
      return [
        label,
        {
          statistics: {
            label,
            id: label,
            mastery: 1 - index / 100,
            halfTimeDays: 1,
            lastRepetitionBefore: convertDayToTimestamp(1),
            numberOfRepetitions: 1,
            examinations: [],
            learningState: 'learning',
          },
        },
      ];
    }),
  ),
});

describe('ConsoleDisplayStatistics with many children', () => {
  let output: string[];

  const press = (name: string, times = 1) => {
    for (let i = 0; i < times; i++) {
      output = [];
      process.stdin.emit('keypress', undefined, { name });
    }
  };

  const view = () => output.slice(output.indexOf('') + 1).map(stripAnsi);
  const childLines = () => view().slice(2);
  const focusedLine = () => view().find((line) => line.includes('> '));

  const start = (numberOfChildren: number) =>
    new ConsoleDisplayStatistics(
      formatStatistics,
      formatStatisticsDetails,
      getStatisticsColor,
      sortChildren,
    ).display(toRecursiveStatistics(createStatisticsTree(numberOfChildren)));

  beforeEach(() => {
    output = [];
    vi.spyOn(console, 'clear').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation((line = '') => {
      output.push(String(line));
    });
  });

  afterEach(() => {
    process.stdin.emit('keypress', 'return', { name: 'return' });
    vi.restoreAllMocks();
  });

  it('shows at most 15 children followed by an ellipsis', () => {
    expect(numberOfInitiallyShownChildren).toBe(15);
    start(35);
    const lines = childLines();
    expect(lines).toHaveLength(16);
    expect(lines[0]).toMatch(/^ {2}> taskDescription 01: /);
    expect(lines[14]).toMatch(/^ {4}taskDescription 15: /);
    expect(lines[15]).toBe('    …');
  });

  it('shows no ellipsis if there are not more than 15 children', () => {
    start(15);
    expect(childLines()).toHaveLength(15);
    expect(view()).not.toContain('    …');
  });

  it('adds the next 15 children when going down from the last shown child', () => {
    start(35);
    press('down', 14);
    expect(focusedLine()).toMatch(/taskDescription 15: /);
    expect(childLines()).toHaveLength(16);

    press('down');
    expect(focusedLine()).toMatch(/taskDescription 16: /);
    const lines = childLines();
    expect(lines).toHaveLength(31);
    expect(lines[29]).toMatch(/taskDescription 30: /);
    expect(lines[30]).toBe('    …');
  });

  it('shows all children after loading the last chunk', () => {
    start(35);
    press('down', 14 + 1 + 14 + 1);
    expect(focusedLine()).toMatch(/taskDescription 31: /);
    const lines = childLines();
    expect(lines).toHaveLength(35);
    expect(lines.every((line) => !line.includes('…'))).toBe(true);
  });

  it('does not add children when going up or when the focus is not in front of the ellipsis', () => {
    start(35);
    press('down', 3);
    press('up');
    expect(childLines()).toHaveLength(16);
  });

  it('adds the children of an expanded child when going down from its last shown child', () => {
    const statistics = toRecursiveStatistics({
      defaultGroupType: 'category',
      statistics: createStatisticsTree(1).statistics,
      children: { parent: createStatisticsTree(20) },
    });
    new ConsoleDisplayStatistics(
      formatStatistics,
      formatStatisticsDetails,
      getStatisticsColor,
      sortChildren,
    ).display(statistics);
    press('right');
    expect(focusedLine()).toMatch(/taskDescription 01: /);
    // parent, heading, 15 children, ellipsis
    expect(childLines()).toHaveLength(18);
    press('down', 14);
    expect(focusedLine()).toMatch(/taskDescription 15: /);
    press('down');
    expect(focusedLine()).toMatch(/taskDescription 16: /);
    expect(childLines()).toHaveLength(22);
  });
});
