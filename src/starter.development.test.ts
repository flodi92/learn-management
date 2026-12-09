import { Development } from './development/development';
import { Result, SaveData, TaskDescription } from './model';
import { Overview } from './overview/overview';
import {
  DisplayComputedStatistics,
  OverviewRecursiveStatistics,
} from './overview/overview.model';
import { Starter } from './starter';
import { TaskPresenter } from './userInterface/taskPresenter';
import { convertDayToTimestamp } from './utils';
import { millisecondsPerDay } from './utils.constants';

describe('Starter development', () => {
  const stop = new Error('stop after one session');
  const tasks = [{ id: 'a', categories: ['category'] }];

  class TestOverview extends Overview<TaskDescription> {
    askForNumberOfTaskDescriptions = vi.fn(async () => 1);
    showSessionFinishedView = vi.fn(async () => {
      throw stop;
    });
    displayComputedStatistics = vi.fn<DisplayComputedStatistics>(
      async () => {},
    );
  }

  class TestPresenter extends TaskPresenter<TaskDescription> {
    private finishHandler: () => void = () => {};

    set onAnswered(_handler: (result: Result) => void) {}

    set onFinished(handler: () => void) {
      this.finishHandler = handler;
    }

    protected isCurrentTaskDescriptionAnsweredCorrectly = () => true;
    protected currentTaskDescriptionWasConfusedWith = () => [];
    protected loadTaskDescription() {}
    protected render() {}
    protected finish() {
      this.finishHandler();
    }

    start = vi.fn(() => this.finish());
  }

  const createStarter = (saved: SaveData, development?: Development) => {
    const saveDataBase = {
      loadSaveData: vi.fn(() => saved.map((result) => ({ ...result }))),
      saveData: vi.fn(),
    };
    const overview = new TestOverview((id) => id);
    const starter = new Starter(
      new TestPresenter(tasks),
      tasks,
      saveDataBase,
      overview,
      development,
    );
    return { starter, overview, saveDataBase };
  };

  it('provides no development actions without development', async () => {
    const { starter, overview } = createStarter([]);
    await expect(starter.start()).rejects.toBe(stop);
    expect(overview.developmentActions).toBeUndefined();
    expect(overview.displayComputedStatistics.mock.calls[0][3]).toBeUndefined();
  });

  it('reloads the data base after a development action and shows the new results', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(10 * millisecondsPerDay));
      const saved = [
        { id: 'a', timestamp: convertDayToTimestamp(8), correctness: 1 },
      ];
      const shiftAllTimestampsBack = vi.fn((timespan: number) => {
        saved[0].timestamp -= timespan;
      });
      const { starter, overview, saveDataBase } = createStarter(saved, {
        shiftAllTimestampsBack,
        insertResult: vi.fn(),
        changeResultCorrectness: vi.fn(),
        deleteResult: vi.fn(),
        changeResultTimestamp: vi.fn(),
      });
      const getStatistics = (statistics: OverviewRecursiveStatistics) =>
        statistics
          .getChildren('category')
          ?.category.getChildren('relevance')?.[1]
          .getChildren('taskDescription')?.a.statistics;
      const taskDescriptionStatistics: unknown[] = [];
      overview.displayComputedStatistics.mockImplementation(
        async (statistics, _toggleSelection, _selection, development) => {
          taskDescriptionStatistics.push(getStatistics(statistics));
          development!.actions.shiftAllDatesBack(3 * millisecondsPerDay);
          taskDescriptionStatistics.push(
            getStatistics(development!.reloadStatistics()),
          );
        },
      );

      await expect(starter.start()).rejects.toBe(stop);
      expect(overview.developmentActions).toBeDefined();
      expect(shiftAllTimestampsBack).toHaveBeenCalledWith(
        3 * millisecondsPerDay,
      );
      expect(saveDataBase.loadSaveData).toHaveBeenCalledTimes(2);
      expect(taskDescriptionStatistics).toMatchObject([
        { lastRepetitionBefore: convertDayToTimestamp(2) },
        { lastRepetitionBefore: convertDayToTimestamp(5) },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });
});
