import { describe, expect, it, vi } from 'vitest';
import { DevelopmentActions } from '../../development/development.actions';
import {
  DisplayComputedStatistics,
  OverviewAggregatedStatisticsItem,
  OverviewGroupType,
  OverviewRecursiveStatistics,
  OverviewSelectionPath,
} from '../overview.model';
import { TaskDescription, TimedResult } from '../../model';
import { computeAggregatedStatistics } from './overview.computeAggregatedStatistics';
import { computeStatistics } from './overview.computeStatistics';
import { computeTaskDescriptionsStatistics } from './overview.computeTaskDescriptionsStatistics';
import { displaySelectableComputedStatistics } from './overview.displaySelectableComputedStatistics';
import { getOverviewGroups } from './overview.getOverviewGroups';
import { getSelectionKey } from './overview.getSelectionKey';
import { toRecursiveStatistics } from './overview.toRecursiveStatistics';
import { convertDayToTimestamp } from '../../utils';
import { getTaskDescriptionsWithChildren } from '../../learnScheduler/learnScheduler.utils/getTaskDescriptionsWithChildren';

const taskDescriptionStatistics: OverviewAggregatedStatisticsItem = {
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
  notLearned: 0,
  learningForRepeat: 0,
  learning: 0,
  learned: 0,
  forRepeat: 0,
  learningState: 'notLearned',
};

const statistics: OverviewRecursiveStatistics = {
  ...toRecursiveStatistics({
    defaultGroupType: 'category',
    statistics: taskDescriptionStatistics,
    children: {
      Fractions: {
        defaultGroupType: 'taskDescription',
        statistics: taskDescriptionStatistics,
      },
    },
  }),
  getChildrenIds: () => ['Fractions'],
};

const taskDescriptionPath: OverviewSelectionPath = [
  ['taskDescription', 'Fractions'],
];

const selectAfterToggles = (
  toggles: number,
  preselectedTaskDescriptionIds: string[] = [],
) =>
  displaySelectableComputedStatistics(
    async (_statistics, toggleSelection) => {
      Array.from({ length: toggles }).forEach(() =>
        toggleSelection(taskDescriptionPath),
      );
    },
    () => statistics,
    preselectedTaskDescriptionIds,
  );

describe('OverviewDisplaySelectableComputedStatistics taskDescription toggling', () => {
  it('selects an unselected taskDescription on the first toggle', async () => {
    expect(await selectAfterToggles(1)).toEqual(['Fractions']);
  });

  it('deselects a taskDescription on the second toggle', async () => {
    expect(await selectAfterToggles(2)).toEqual([]);
  });

  it('alternates between selected and unselected without an explicit false state', async () => {
    expect(await selectAfterToggles(3)).toEqual(['Fractions']);
  });

  it('deselects a preselected taskDescription on the first toggle', async () => {
    expect(await selectAfterToggles(1, ['Fractions'])).toEqual([]);
  });
});

describe('OverviewDisplaySelectableComputedStatistics group toggling', () => {
  const idsOfPaths: Record<string, string[]> = {
    [JSON.stringify([['category', 'characterClass']])]: ['a', 'b'],
    [JSON.stringify([['relevance', '2']])]: ['a', 'b'],
    [JSON.stringify([['relevance', '1']])]: ['c'],
    [JSON.stringify([
      ['relevance', '2'],
      ['category', 'characterClass'],
    ])]: ['a', 'b'],
  };
  const groupStatistics: OverviewRecursiveStatistics = {
    statistics: taskDescriptionStatistics,
    getChildren: () => undefined,
    getChildrenIds: (path) => idsOfPaths[JSON.stringify(path)],
  };

  const selectAfter = (paths: OverviewSelectionPath[], preselected: string[]) =>
    displaySelectableComputedStatistics(
      async (_statistics, toggleSelection) => {
        paths.forEach((path) => toggleSelection(path));
      },
      () => groupStatistics,
      preselected,
    );

  const category: OverviewSelectionPath = [['category', 'characterClass']];
  const relevance: OverviewSelectionPath = [['relevance', '2']];

  it('lets a later selection of a group win over an earlier unselection of an overlapping group', async () => {
    expect(await selectAfter([category, category, relevance], [])).toEqual([
      'a',
      'b',
    ]);
  });

  it('lets a later unselection of a group win over an earlier selection of an overlapping group', async () => {
    expect(await selectAfter([relevance, category, category], [])).toEqual([]);
  });

  it('unselects preselected taskDescriptions with a later group unselection', async () => {
    expect(await selectAfter([relevance, relevance], ['a', 'c'])).toEqual([
      'c',
    ]);
  });

  it('resolves a group selection the same way for paths with and without default parent groups', async () => {
    const nested: OverviewSelectionPath = [
      ['relevance', '2'],
      ['category', 'characterClass'],
    ];
    expect(await selectAfter([nested], [])).toEqual(['a', 'b']);
    expect(await selectAfter([category], [])).toEqual(['a', 'b']);
  });
});

describe('OverviewDisplaySelectableComputedStatistics selectionState group toggling', () => {
  const tasks: TaskDescription[] = [
    { id: 'a', categories: ['x'] },
    { id: 'b', categories: ['x'] },
    { id: 'c', categories: ['y'] },
  ];
  const taskDescriptionWithChildrenMapping =
    getTaskDescriptionsWithChildren(tasks);

  // Only taskDescriptions with results appear in the statistics
  const results: TimedResult[] = tasks.map(({ id }) => ({
    id,
    timestamp: 0,
    correctness: 1,
  }));

  const groupTypes: OverviewGroupType[] = ['category'];
  const optionalGroupTypes: OverviewGroupType[] = ['selectionState'];

  const selectAfter = (
    steps: OverviewSelectionPath[],
    preselected: string[] = [],
  ) =>
    displaySelectableComputedStatistics(
      async (_statistics, toggleSelection) =>
        steps.forEach((path) => toggleSelection(path)),
      (getSelectedIds, getGroupSelection) =>
        computeStatistics(
          taskDescriptionWithChildrenMapping,
          results,
          0,
          (id) => id,
          groupTypes,
          optionalGroupTypes,
          getOverviewGroups,
          computeTaskDescriptionsStatistics,
          computeAggregatedStatistics,
          getSelectedIds,
          (parentGroups) => getGroupSelection()[getSelectionKey(parentGroups)],
        ),
      preselected,
    );

  const notSelected: OverviewSelectionPath = [
    ['selectionState', 'notSelected'],
  ];
  const selected: OverviewSelectionPath = [['selectionState', 'selected']];

  it('selects everything that is not selected yet', async () => {
    expect(await selectAfter([notSelected], ['a'])).toEqual(['a', 'b', 'c']);
  });

  it('unselects everything that is selected', async () => {
    expect(await selectAfter([selected], ['a', 'c'])).toEqual([]);
  });

  it('only affects the taskDescriptions of the parent groups', async () => {
    expect(
      await selectAfter(
        [
          [
            ['category', 'x'],
            ['selectionState', 'notSelected'],
          ],
        ],
        ['c'],
      ),
    ).toEqual(['c', 'a', 'b']);
  });

  it('can keep toggling after the toggled group has disappeared', async () => {
    expect(
      await selectAfter(
        [
          notSelected,
          [['taskDescription', 'b']],
          [['category', 'y']],
          [['category', 'y']],
        ],
        ['a'],
      ),
    ).toEqual(['a']);
  });
});

describe('OverviewDisplaySelectableComputedStatistics development', () => {
  const developmentActions = new DevelopmentActions(
    {
      shiftAllTimestampsBack: vi.fn(),
      insertResult: vi.fn(),
      changeResultCorrectness: vi.fn(),
      deleteResult: vi.fn(),
      changeResultTimestamp: vi.fn(),
    },
    vi.fn(),
  );

  it('provides no development to the display without development actions', async () => {
    const display = vi.fn<DisplayComputedStatistics>(async () => {});
    await displaySelectableComputedStatistics(display, () => statistics, []);
    expect(display.mock.calls[0][3]).toBeUndefined();
  });

  it('reloads the statistics and keeps the selection', async () => {
    const reloadedStatistics = { ...statistics };
    const createStatistics = vi
      .fn<() => OverviewRecursiveStatistics>()
      .mockReturnValueOnce(statistics)
      .mockReturnValueOnce(reloadedStatistics);
    const reloaded: OverviewRecursiveStatistics[] = [];

    const selected = await displaySelectableComputedStatistics(
      async (_statistics, toggleSelection, _selection, development) => {
        toggleSelection(taskDescriptionPath);
        expect(development?.actions).toBe(developmentActions);
        reloaded.push(development!.reloadStatistics());
      },
      createStatistics,
      [],
      developmentActions,
    );

    expect(reloaded).toEqual([reloadedStatistics]);
    expect(reloaded[0]).toBe(reloadedStatistics);
    expect(selected).toEqual(['Fractions']);
  });
});
