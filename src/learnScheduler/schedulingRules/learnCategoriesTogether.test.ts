import { LearningState, TaskDescriptionWithStatistics } from '../../model';
import { learnCategoriesTogether } from './learnCategoriesTogether';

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
  describe('learnCategoriesTogetherSorting', () => {
    const learnCategoriesTogetherSorting =
      learnCategoriesTogether.sortingFunctionCreator!;
    const createTaskDescription = (
      id: string,
      learningState: LearningState = 'notLearned',
      categories?: string[],
    ) => ({ id, learningState, categories }) as TaskDescriptionWithStatistics;

    const sortIds = (
      tasks: TaskDescriptionWithStatistics[],
      all: TaskDescriptionWithStatistics[],
      scheduled: TaskDescriptionWithStatistics[] = [],
    ) =>
      tasks
        .toSorted(
          learnCategoriesTogetherSorting({
            scheduled,
            all,
            canBeScheduled: [],
            injectionMap: {},
          }),
        )
        .map((task) => task.id);

    it('sorts tasks by known categories after penalizing unknown ones', () => {
      const learning = createTaskDescription('learning', 'learning', [
        'a',
        'b',
      ]);
      const none = createTaskDescription('none');
      const one = createTaskDescription('one', 'notLearned', ['a']);
      const two = createTaskDescription('two', 'notLearned', ['a', 'b']);
      const all = [learning, none, one, two];

      getPermutations([none, one, two]).forEach((permutation) =>
        expect(sortIds(permutation, all)).toEqual(['two', 'one', 'none']),
      );
    });

    it('counts categories of scheduled tasks as known', () => {
      const scheduled = createTaskDescription('scheduled', 'notLearned', [
        'known',
      ]);
      const knownOnly = createTaskDescription('knownOnly', 'notLearned', [
        'known',
      ]);
      const newOnly = createTaskDescription('newOnly', 'notLearned', ['new']);
      const all = [scheduled, knownOnly, newOnly];

      getPermutations([newOnly, knownOnly]).forEach((permutation) =>
        expect(sortIds(permutation, all, [scheduled])).toEqual([
          'knownOnly',
          'newOnly',
        ]),
      );
    });

    it('penalizes categories that are neither learning nor scheduled', () => {
      const notLearned = createTaskDescription('notLearned', 'notLearned', [
        'a',
      ]);
      const learned = createTaskDescription('learned', 'learned', ['b']);
      const forRepeat = createTaskDescription('forRepeat', 'forRepeat', ['c']);
      const withCategories = createTaskDescription(
        'withCategories',
        'notLearned',
        ['a', 'b', 'c'],
      );
      const without = createTaskDescription('without');
      const all = [notLearned, learned, forRepeat, withCategories, without];

      expect(
        learnCategoriesTogetherSorting({
          scheduled: [],
          all,
          canBeScheduled: [],
          injectionMap: {},
        })(withCategories, without),
      ).toBeGreaterThan(0);
    });

    it('still ignores repeated known categories when comparing known ones', () => {
      const learning = createTaskDescription('learning', 'learning', ['known']);
      const manyKnown = createTaskDescription('manyKnown', 'notLearned', [
        'known',
        'known',
      ]);
      const twoKnown = createTaskDescription('twoKnown', 'notLearned', [
        'known',
        'other',
      ]);
      const all = [learning, manyKnown, twoKnown];

      expect(
        learnCategoriesTogetherSorting({
          scheduled: [],
          all,
          canBeScheduled: [],
          injectionMap: {},
        })(manyKnown, twoKnown),
      ).toBe(-1);
    });

    it('does not give extra priority for repeated known categories alone', () => {
      const learning = createTaskDescription('learning', 'learning', ['known']);
      const repeatedKnown = createTaskDescription(
        'repeatedKnown',
        'notLearned',
        ['known', 'known'],
      );
      const singleKnown = createTaskDescription('singleKnown', 'notLearned', [
        'known',
      ]);
      const all = [learning, repeatedKnown, singleKnown];

      expect(
        learnCategoriesTogetherSorting({
          scheduled: [],
          all,
          canBeScheduled: [],
          injectionMap: {},
        })(repeatedKnown, singleKnown),
      ).toBe(0);
    });

    it('uses unknown categories as tie-breaker when known categories are equal', () => {
      const learning = createTaskDescription('learning', 'learning', ['known']);
      const a = createTaskDescription('a', 'notLearned', ['known', 'x']);
      const b = createTaskDescription('b', 'notLearned', ['known']);
      const c = createTaskDescription('c');
      const d = createTaskDescription('d', 'notLearned', ['y']);
      const compare = learnCategoriesTogetherSorting({
        scheduled: [],
        all: [learning, a, b, c, d],
        canBeScheduled: [],
        injectionMap: {},
      });

      expect(compare(a, b)).toBeGreaterThan(0);
      expect(compare(c, d)).toBeLessThan(0);
    });
  });
});

