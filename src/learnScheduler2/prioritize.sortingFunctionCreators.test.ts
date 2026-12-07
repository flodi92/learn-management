import { LearningState } from '../model';
import {
  Priorization,
  TaskDescriptionWithStatistics,
} from './learnScheduler.model';
import {
  createComplexitySortingFunction,
  createLearningStateSortingFunction,
  createRelevanceSortingFunction,
} from './prioritize.sortingFunctionCreators';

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

  describe('createRelevanceSortingFunction', () => {
    const createTaskDescription = (id: string, relevance?: number) =>
      ({ id, relevance }) as TaskDescriptionWithStatistics;

    const sortIds = (tasks: TaskDescriptionWithStatistics[]) =>
      tasks
        .toSorted(createRelevanceSortingFunction({} as Priorization))
        .map((task) => task.id);

    it('sorts by relevance from 0 to 3', () => {
      const tasks = [
        createTaskDescription('relevance2', 2),
        createTaskDescription('relevance3', 3),
        createTaskDescription('relevance1', 1),
      ];

      expect(sortIds(tasks)).toEqual([
        'relevance1',
        'relevance2',
        'relevance3',
      ]);
    });

    it('treats a missing relevance as 0', () => {
      const tasks = [
        createTaskDescription('relevance1', 1),
        createTaskDescription('missing'),
        createTaskDescription('relevance0', 0),
      ];

      expect(sortIds(tasks)).toEqual(['missing', 'relevance0', 'relevance1']);
    });

    it('returns 0 for equal relevance', () => {
      const compare = createRelevanceSortingFunction({} as Priorization);

      expect(
        compare(createTaskDescription('a', 2), createTaskDescription('b', 2)),
      ).toBe(0);
    });
  });

  describe('createComplexitySortingFunction', () => {
    const createTaskDescription = (id: string, complexity?: number) =>
      ({ id, complexity }) as TaskDescriptionWithStatistics;

    const sortIds = (tasks: TaskDescriptionWithStatistics[]) =>
      tasks
        .toSorted(createComplexitySortingFunction({} as Priorization))
        .map((task) => task.id);

    it('sorts by complexity from 0 to 3', () => {
      const tasks = [
        createTaskDescription('complexity2', 2),
        createTaskDescription('complexity3', 3),
        createTaskDescription('complexity1', 1),
      ];

      expect(sortIds(tasks)).toEqual([
        'complexity1',
        'complexity2',
        'complexity3',
      ]);
    });

    it('treats a missing complexity as 0', () => {
      const tasks = [
        createTaskDescription('complexity1', 1),
        createTaskDescription('missing'),
        createTaskDescription('complexity0', 0),
      ];

      expect(sortIds(tasks)).toEqual(['missing', 'complexity0', 'complexity1']);
    });

    it('returns 0 for equal complexity', () => {
      const compare = createComplexitySortingFunction({} as Priorization);

      expect(
        compare(createTaskDescription('a', 2), createTaskDescription('b', 2)),
      ).toBe(0);
    });
  });
});
