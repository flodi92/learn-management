import { LearningState } from '../model';
import {
  Priorization,
  TaskDescriptionWithStatistics,
} from './learnScheduler.model';
import { createLearningStateSortingFunction } from './prioritize.sortingFunctionCreators';

describe('prioritize.sortingFunctionCreators', () => {
  describe('createLearningStateSortingFunction', () => {
    const createTaskDescription = (id: string, learningState: LearningState) =>
      ({ id, learningState }) as TaskDescriptionWithStatistics;

    const sortIds = (tasks: TaskDescriptionWithStatistics[]) =>
      tasks
        .toSorted(createLearningStateSortingFunction({} as Priorization))
        .map((task) => task.id);

    it('sorts learning before notLearned before learned', () => {
      const tasks = [
        createTaskDescription('learning1', 'learning'),
        createTaskDescription('notLearned1', 'notLearned'),
        createTaskDescription('learned1', 'learned'),
      ];

      expect(sortIds(tasks)).toEqual(['learning1', 'notLearned1', 'learned1']);
    });

    it('sorts a mixed array with all learning states', () => {
      const tasks = [
        createTaskDescription('notLearned1', 'notLearned'),
        createTaskDescription('forRepeat1', 'forRepeat'),
        createTaskDescription('learned1', 'learned'),
        createTaskDescription('learning1', 'learning'),
        createTaskDescription('learned2', 'learned'),
        createTaskDescription('notLearned2', 'notLearned'),
      ];

      expect(sortIds(tasks)).toEqual([
        'forRepeat1',
        'learning1',
        'notLearned1',
        'notLearned2',
        'learned1',
        'learned2',
      ]);
    });

    it('treats forRepeat and learning as equal and keeps their order', () => {
      const tasks = [
        createTaskDescription('learning1', 'learning'),
        createTaskDescription('forRepeat1', 'forRepeat'),
        createTaskDescription('learning2', 'learning'),
      ];

      expect(sortIds(tasks)).toEqual(['learning1', 'forRepeat1', 'learning2']);
    });

    it('returns 0 for equal learning states', () => {
      const compare = createLearningStateSortingFunction({} as Priorization);

      expect(
        compare(
          createTaskDescription('a', 'learned'),
          createTaskDescription('b', 'learned'),
        ),
      ).toBe(0);
    });
  });
});
