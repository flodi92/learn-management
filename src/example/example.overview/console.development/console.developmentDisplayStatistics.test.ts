import { Development } from '../../../development/development';
import { DevelopmentActions } from '../../../development/development.actions';
import { TimedResult } from '../../../model';
import { OverviewRecursiveStatistics } from '../../../overview/overview.model';
import { computeTaskDescriptionsStatistics } from '../../../overview/overview.utils/overview.computeTaskDescriptionsStatistics';
import { toRecursiveStatistics } from '../../../overview/overview.utils/overview.toRecursiveStatistics';
import { getTaskDescriptionsWithChildren } from '../../../learnScheduler/learnScheduler.utils/getTaskDescriptionsWithChildren';
import {
  millisecondsPerDay,
  millisecondsPerMinute,
} from '../../../utils.constants';
import {
  formatStatistics,
  formatStatisticsDetails,
} from '../console.displayStatisticsItem.utils/console.formatStatistics';
import { getStatisticsColor } from '../console.displayStatisticsItem.utils/console.getStatisticsColor';
import { sortChildren } from '../console.displayStatisticsItem.utils/console.sortChildren';
import { ConsoleDevelopmentDisplayStatistics } from './console.developmentDisplayStatistics';

const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, '');

const readline = vi.hoisted(() => ({
  answer: '',
  question: vi.fn(),
  close: vi.fn(),
}));

vi.mock('node:readline/promises', () => ({
  createInterface: () => readline,
}));

describe('ConsoleDevelopmentDisplayStatistics', () => {
  const now = 100 * millisecondsPerDay;
  const daysBefore = (days: number) => now - days * millisecondsPerDay;

  let output: string[];
  let results: TimedResult[];
  let isFinished: boolean;
  let reloadStatistics: ReturnType<
    typeof vi.fn<() => OverviewRecursiveStatistics>
  >;

  const developmentBackend: Development = {
    shiftAllTimestampsBack: (timespan) => {
      results.forEach((result) => {
        result.timestamp -= timespan;
      });
    },
    insertResult: (id, timestamp, correctness) => {
      results.push({ id, timestamp, correctness });
    },
    deleteResult: (id, timestamp) => {
      const index = results.findLastIndex(
        (result) => result.id === id && result.timestamp === timestamp,
      );
      results.splice(index, 1);
    },
    changeResultCorrectness: (id, timestamp, correctness) => {
      results.findLast(
        (result) => result.id === id && result.timestamp === timestamp,
      )!.correctness = correctness;
    },
    changeResultTimestamp: (id, timestamp, newTimestamp) => {
      results.findLast(
        (result) => result.id === id && result.timestamp === timestamp,
      )!.timestamp = newTimestamp;
    },
  };

  const createStatistics = () => {
    const taskDescriptionWithChildrenMapping = getTaskDescriptionsWithChildren([
      { id: 'a' },
    ]);
    const [, , statistics] = computeTaskDescriptionsStatistics(
      taskDescriptionWithChildrenMapping,
      results,
      now,
      (id) => id,
    ).find(([id]) => id === 'a')!;
    return toRecursiveStatistics({
      defaultGroupType: 'taskDescription',
      statistics: {
        selected: 0,
        selectedByLearningState: {
          notLearned: 0,
          learningForRepeat: 0,
          learning: 0,
          learned: 0,
          forRepeat: 0,
        },
        selectionState: 'implicitNoSelection',
        notLearned: 0,
        learningForRepeat: 0,
        learning: 1,
        learned: 0,
        forRepeat: 0,
        learningState: 'learning',
      },
      children: { a: { statistics } },
    });
  };

  const flush = () => new Promise((resolve) => setTimeout(resolve));

  const pressKey = (character: string | undefined, name?: string) => {
    output = [];
    process.stdin.emit('keypress', character, { name });
  };

  const press = (name: string) => pressKey(undefined, name);

  const type = (text: string) =>
    [...text].forEach((character) =>
      pressKey(character, /[a-z]/.test(character) ? character : undefined),
    );

  const showHelp = () => pressKey('m', 'm');

  const view = () => output.slice(output.indexOf('') + 1).map(stripAnsi);
  const examinations = () => view().filter((line) => line.includes('before: '));

  beforeEach(() => {
    output = [];
    isFinished = false;
    results = [{ id: 'a', timestamp: daysBefore(4), correctness: 0.3 }];
    readline.question.mockImplementation(async () => readline.answer);
    readline.close.mockClear();
    vi.spyOn(console, 'clear').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation((line = '') => {
      output.push(String(line));
    });
  });

  const start = (statisticsFactory = createStatistics) => {
    reloadStatistics = vi.fn(statisticsFactory);
    new ConsoleDevelopmentDisplayStatistics(
      formatStatistics,
      formatStatisticsDetails,
      getStatisticsColor,
      sortChildren,
      () => {},
      undefined,
      {
        actions: new DevelopmentActions(
          developmentBackend,
          () => {},
          () => now,
        ),
        reloadStatistics,
      },
    )
      .display(statisticsFactory())
      .then(() => {
        isFinished = true;
      });
    press('right');
  };

  afterEach(() => {
    press('escape');
    press('return');
    vi.restoreAllMocks();
  });

  it('explains the development keys and shows the input typed so far', () => {
    start();
    showHelp();
    expect(output.slice(0, 7).map(stripAnsi).join('\n')).toMatch(
      /development: dt.*\ndevelopment on a focused examination: dn.*dc.*d30%.*d3d.*\ndevelopment input: $/,
    );
    pressKey('d', 'd');
    expect(output.map(stripAnsi)).toContain('development input: d');
  });

  it('inserts a correct result with the timestamp of the focused examination', () => {
    start();
    type('dn');
    expect(results).toEqual([
      { id: 'a', timestamp: daysBefore(4), correctness: 0.3 },
      { id: 'a', timestamp: daysBefore(4), correctness: 1 },
    ]);
    // Both examinations have the same timestamp, so the focus stays on the first one
    expect(examinations()).toEqual([
      '    > 4 days before: incorrect',
      '      4 days before: correct',
    ]);
  });

  it('toggles the correctness of the focused examination', () => {
    start();
    type('dc');
    expect(results[0].correctness).toBe(1);
    expect(examinations()).toEqual(['    > 4 days before: correct']);

    type('dc');
    expect(results[0].correctness).toBe(0);
    expect(examinations()).toEqual(['    > 4 days before: incorrect']);
  });

  it('deletes the focused examination', () => {
    start();
    type('dn');
    type('dx');
    expect(results).toEqual([
      { id: 'a', timestamp: daysBefore(4), correctness: 0.3 },
    ]);
    expect(examinations()).toEqual(['    > 4 days before: incorrect']);
  });

  it('sets the correctness of the focused examination', () => {
    start();
    type('d80%');
    expect(results[0].correctness).toBe(0.8);
    expect(examinations()).toEqual(['    > 4 days before: correct']);
  });

  it('moves the focused examination to the given time before now and keeps it focused', () => {
    results.push({ id: 'a', timestamp: daysBefore(5), correctness: 1 });
    start();
    expect(examinations()).toEqual([
      '    > 4 days before: incorrect',
      '      5 days before: correct',
    ]);

    type('d8d');
    expect(results[0].timestamp).toBe(daysBefore(8));
    expect(examinations()).toEqual([
      '      5 days before: correct',
      '    > 8 days before: incorrect',
    ]);
  });

  it('works with hours and minutes', () => {
    start();
    type('d2h');
    expect(results[0].timestamp).toBe(now - 2 * 60 * millisecondsPerMinute);
    type('d4m');
    expect(results[0].timestamp).toBe(now - 4 * millisecondsPerMinute);
  });

  it('follows the result into another group if the manipulation changes its group', () => {
    const createStatisticsByLearningState = () => {
      const taskDescriptionWithChildrenMapping =
        getTaskDescriptionsWithChildren([{ id: 'a' }]);
      const [, , statistics] = computeTaskDescriptionsStatistics(
        taskDescriptionWithChildrenMapping,
        results,
        now,
        (id) => id,
      )[0];
      const aggregated = {
        selected: 0,
        selectedByLearningState: {
          notLearned: 0,
          learningForRepeat: 0,
          learning: 0,
          learned: 0,
          forRepeat: 0,
        },
        selectionState: 'implicitNoSelection',
        notLearned: 0,
        learningForRepeat: 0,
        learning: 0,
        learned: 0,
        forRepeat: 0,
        learningState: 'learning',
      } as const;
      const group = {
        statistics: aggregated,
        defaultGroupType: 'taskDescription',
        children: { a: { statistics } },
      } as const;
      return toRecursiveStatistics({
        statistics: aggregated,
        defaultGroupType: 'learningState',
        children:
          results[0].correctness > 0.5
            ? { learned: group }
            : { learned: { statistics: aggregated }, notLearned: group },
      });
    };
    results[0].correctness = 1;
    start(createStatisticsByLearningState);
    press('right');
    expect(examinations()).toEqual(['        > 4 days before: correct']);

    type('dc');
    expect(results[0].correctness).toBe(0);
    expect(examinations()).toEqual(['        > 4 days before: incorrect']);
    expect(view().join('\n')).toContain('not learned');

    type('dc');
    expect(examinations()).toEqual(['        > 4 days before: correct']);
  });

  it('has no effect if no examination is focused', () => {
    start();
    press('left');
    reloadStatistics.mockClear();
    type('dc');
    type('d1d');
    expect(results).toEqual([
      { id: 'a', timestamp: daysBefore(4), correctness: 0.3 },
    ]);
    expect(reloadStatistics).not.toHaveBeenCalled();
  });

  it('inserts a correct result with the current time for a focused taskDescription', () => {
    start();
    press('left');
    type('dn');
    expect(results).toEqual([
      { id: 'a', timestamp: daysBefore(4), correctness: 0.3 },
      { id: 'a', timestamp: now, correctness: 1 },
    ]);
    expect(examinations()).toEqual([
      '    > less than a minute before: correct',
      '      4 days before: incorrect',
    ]);
  });

  it('ignores invalid input', () => {
    start();
    showHelp();
    type('dy');
    type('d101%');
    expect(results).toEqual([
      { id: 'a', timestamp: daysBefore(4), correctness: 0.3 },
    ]);
    expect(output.map(stripAnsi)).toContain('development input: ');
  });

  it('does not treat keys without the prefix as development input', () => {
    start();
    type('x3q');
    expect(output).toEqual([]);
    expect(results[0].timestamp).toBe(daysBefore(4));
  });

  it('discards the pending input with escape, backspace and enter instead of finishing the display', async () => {
    start();
    showHelp();
    type('d3');
    pressKey(undefined, 'backspace');
    expect(output.map(stripAnsi)).toContain('development input: d');
    pressKey(undefined, 'escape');
    expect(output.map(stripAnsi)).toContain('development input: ');
    type('d3');
    press('return');
    await flush();
    expect(isFinished).toBe(false);
    expect(output.map(stripAnsi)).toContain('development input: ');

    press('return');
    await flush();
    expect(isFinished).toBe(true);
  });

  it('keeps navigating with the arrow keys and discards the pending input', () => {
    start();
    showHelp();
    type('d3');
    press('left');
    expect(output.map(stripAnsi)).toContain('development input: ');
    expect(view()).toEqual(
      expect.arrayContaining([expect.stringMatching(/^ {2}> a: /)]),
    );
  });

  it('sets all timestamps back in an own view and returns to the focused examination', async () => {
    start();
    readline.answer = '2d';
    type('dt');
    await flush();
    expect(results[0].timestamp).toBe(daysBefore(6));
    expect(readline.close).toHaveBeenCalledOnce();
    expect(examinations()).toEqual(['    > 6 days before: incorrect']);

    type('dc');
    expect(results[0].correctness).toBe(1);
  });

  it('sets all timestamps back right away without opening the shift view', () => {
    start();
    readline.close.mockClear();
    type('dg2d');
    expect(results[0].timestamp).toBe(daysBefore(6));
    expect(readline.close).not.toHaveBeenCalled();
    expect(examinations()).toEqual(['    > 6 days before: incorrect']);
  });

  it('keeps the display unchanged if the shift view is cancelled', async () => {
    start();
    readline.answer = '';
    type('dt');
    await flush();
    expect(results[0].timestamp).toBe(daysBefore(4));
    expect(examinations()).toEqual(['    > 4 days before: incorrect']);
  });
});
