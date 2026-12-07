import { LearningState } from '../model';
import {
  Priorization,
  TaskDescriptionWithStatistics,
} from './learnScheduler.model';
import {
  createComplexitySortingFunction,
  createLearningStateSortingFunction,
  createParentSortingFunction,
  createRelevanceSortingFunction,
} from './prioritize.sortingFunctionCreators';

const getPermutations = <T>(items: T[]): T[][] =>
  items.length <= 1
    ? [items]
    : items.flatMap((item, index) =>
        getPermutations(items.filter((_, i) => i !== index)).map((rest) => [
          item,
          ...rest,
        ]),
      );

describe('prioritize.sortingFunctionCreators', () => {
  describe('createParentSortingFunction', () => {
    const createTaskDescription = (
      id: string,
      learningState: LearningState,
      parents?: string[],
    ) => ({ id, learningState, parents }) as TaskDescriptionWithStatistics;

    const sortIds = (
      tasks: TaskDescriptionWithStatistics[],
      scheduled: TaskDescriptionWithStatistics[],
      all: TaskDescriptionWithStatistics[],
    ) =>
      tasks
        .toSorted(
          createParentSortingFunction({
            scheduled,
            all,
            canBeScheduled: [],
          }),
        )
        .map((task) => task.id);

    const sortPermutations = (
      tasks: TaskDescriptionWithStatistics[],
      scheduled: TaskDescriptionWithStatistics[] = [],
    ) =>
      getPermutations(tasks).map((permutation) =>
        sortIds(permutation, scheduled, tasks),
      );

    it('sorts a task after its not learned, not scheduled parent', () => {
      const parent = createTaskDescription('parent', 'notLearned');
      const child = createTaskDescription('child', 'notLearned', ['parent']);

      sortPermutations([parent, child]).forEach((ids) =>
        expect(ids).toEqual(['parent', 'child']),
      );
    });

    it('sorts a task after a task whose parent is not learned and not scheduled', () => {
      const parent = createTaskDescription('parent', 'notLearned');
      const child = createTaskDescription('child', 'learning', ['parent']);
      const other = createTaskDescription('other', 'learning');

      sortPermutations([parent, child, other]).forEach((ids) =>
        expect(ids.at(-1)).toBe('child'),
      );
    });

    it('does not sort a task after a parent that is already scheduled', () => {
      const parent = createTaskDescription('parent', 'notLearned');
      const child = createTaskDescription('child', 'learning', ['parent']);
      const compare = createParentSortingFunction({
        scheduled: [parent],
        all: [parent, child],
        canBeScheduled: [],
      });

      expect(compare(child, createTaskDescription('other', 'learning'))).toBe(
        0,
      );
    });

    it('does not sort a task after a parent that is already learned', () => {
      const parent = createTaskDescription('parent', 'learned');
      const child = createTaskDescription('child', 'notLearned', ['parent']);
      const other = createTaskDescription('other', 'notLearned');
      const compare = createParentSortingFunction({
        scheduled: [],
        all: [parent, child, other],
        canBeScheduled: [],
      });

      expect(compare(child, other)).toBe(0);
      expect(compare(other, child)).toBe(0);
    });

    it('sorts a task after a parent that is learning', () => {
      const parent = createTaskDescription('parent', 'learning');
      const child = createTaskDescription('child', 'learning', ['parent']);

      sortPermutations([parent, child]).forEach((ids) =>
        expect(ids).toEqual(['parent', 'child']),
      );
    });

    it('returns 1 if a depends on b and -1 if b depends on a', () => {
      const parent = createTaskDescription('parent', 'learned');
      const child = createTaskDescription('child', 'learned', ['parent']);
      const compare = createParentSortingFunction({
        scheduled: [],
        all: [parent, child],
        canBeScheduled: [],
      });

      expect(compare(child, parent)).toBe(1);
      expect(compare(parent, child)).toBe(-1);
    });

    it('returns 0 for unrelated tasks and tasks without parents', () => {
      const a = createTaskDescription('a', 'notLearned');
      const b = createTaskDescription('b', 'notLearned', ['unknown']);
      const compare = createParentSortingFunction({
        scheduled: [],
        all: [a, b],
        canBeScheduled: [],
      });

      expect(compare(a, b)).toBe(0);
      expect(compare(b, a)).toBe(0);
    });
  });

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
