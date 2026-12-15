import { Result, TaskDescription } from './model';
import { DisplayComputedStatistics } from './overview/overview.model';
import { Overview } from './overview/overview';
import { Starter } from './starter';
import { TaskPresenter } from './userInterface/taskPresenter';
import { millisecondsPerDay } from './utils.constants';
import { convertDayToTimestamp } from './utils';

describe('Starter', () => {
  it('suggests a session and displays statistics from the same scheduler history', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(29 * millisecondsPerDay));
      const tasks = [
        { id: 'a', categories: ['category'] },
        { id: 'b', categories: ['category'] },
      ];
      const saved = [...Array(10).keys()].map((day) => ({
        id: 'a',
        timestamp: convertDayToTimestamp(day),
        correctness: 1,
      }));
      const saveDataBase = {
        loadSaveData: vi.fn(() => [...saved]),
        saveData: vi.fn(),
      };
      const stop = new Error('stop after one session');

      class TestOverview extends Overview<TaskDescription> {
        askForNumberOfTaskDescriptions = vi.fn(async () => 2);
        showSessionFinishedView = vi.fn(async () => {
          throw stop;
        });
        displayComputedStatistics = vi.fn<DisplayComputedStatistics>(
          async () => {},
        );
      }

      class TestPresenter extends TaskPresenter<TaskDescription> {
        private answer: (result: Result) => void = () => {};
        private finishHandler: () => void = () => {};

        set onAnswered(handler: (result: Result) => void) {
          this.answer = handler;
        }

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

        start = vi.fn((session: TaskDescription[]) => {
          this.answer({ id: session[0].id, correctness: 0.8 });
          this.finish();
        });
      }

      const overview = new TestOverview((id) => id);
      const presenter = new TestPresenter(tasks);
      const starter = new Starter(presenter, tasks, saveDataBase, overview);
      await expect(starter.start()).rejects.toBe(stop);

      const session = presenter.start.mock.calls[0][0];
      expect(session.map(({ id }) => id).sort()).toEqual(['a', 'b']);
      const statistics = overview.displayComputedStatistics.mock.calls[0][0];
      expect(statistics.statistics).toMatchObject({
        selected: 2,
        notLearned: 2,
        forRepeat: 0,
        learning: 0,
        learned: 0,
      });
      expect(statistics.statistics).toHaveProperty(
        'globalStatistics.maximizeTowards1',
      );
      expect(statistics.statistics).toHaveProperty('globalStatistics.keep0');
      const children = statistics
        .getChildren('category')
        ?.category.getChildren('relevance')?.[1]
        .getChildren('taskDescription');
      expect(children?.a.statistics).toMatchObject({
        learningState: 'notLearned',
        numberOfRepetitions: 10,
        lastRepetitionBefore: convertDayToTimestamp(20),
      });
      expect(children?.b.statistics).toMatchObject({
        learningState: 'notLearned',
        numberOfRepetitions: 0,
        mastery: 0,
        lastRepetitionBefore: Infinity,
      });
      expect(saveDataBase.saveData).toHaveBeenCalledWith([
        ...saved,
        {
          id: session[0].id,
          timestamp: convertDayToTimestamp(29),
          correctness: 0.8,
        },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });
});
