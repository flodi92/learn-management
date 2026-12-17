import { LearningState, TaskDescriptionWithStatistics } from '../../model';
import { learnParentsAfterChildren } from './learnParentsAfterChildren';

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
  describe('learnParentsAfterChildrenSorting', () => {
    const learnParentsAfterChildrenSorting =
      learnParentsAfterChildren.sortingFunctionCreator!;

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
          learnParentsAfterChildrenSorting({
            scheduled,
            all,
            canBeScheduled: [],
            injectionMap: {},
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
      const compare = learnParentsAfterChildrenSorting({
        scheduled: [parent],
        all: [parent, child],
        canBeScheduled: [],
        injectionMap: {},
      });

      expect(compare(child, createTaskDescription('other', 'learning'))).toBe(
        0,
      );
    });

    it('does not sort a task after a parent that is already learned', () => {
      const parent = createTaskDescription('parent', 'learned');
      const child = createTaskDescription('child', 'notLearned', ['parent']);
      const other = createTaskDescription('other', 'notLearned');
      const compare = learnParentsAfterChildrenSorting({
        scheduled: [],
        all: [parent, child, other],
        canBeScheduled: [],
        injectionMap: {},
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
      const compare = learnParentsAfterChildrenSorting({
        scheduled: [],
        all: [parent, child],
        canBeScheduled: [],
        injectionMap: {},
      });

      expect(compare(child, parent)).toBe(1);
      expect(compare(parent, child)).toBe(-1);
    });

    it('returns 0 for unrelated tasks and tasks without parents', () => {
      const a = createTaskDescription('a', 'notLearned');
      const b = createTaskDescription('b', 'notLearned', ['unknown']);
      const compare = learnParentsAfterChildrenSorting({
        scheduled: [],
        all: [a, b],
        canBeScheduled: [],
        injectionMap: {},
      });

      expect(compare(a, b)).toBe(0);
      expect(compare(b, a)).toBe(0);
    });
  });
});

