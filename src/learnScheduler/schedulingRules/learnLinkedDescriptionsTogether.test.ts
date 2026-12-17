import { LearningState, TaskDescriptionWithStatistics } from '../../model';
import { learnLinkedDescriptionsTogether } from './learnLinkedDescriptionsTogether';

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
  describe('learnLinkedDescriptionsTogetherSorting', () => {
    const learnLinkedDescriptionsTogetherSorting =
      learnLinkedDescriptionsTogether.sortingFunctionCreator!;
    const createTaskDescription = (
      id: string,
      learningState: LearningState = 'notLearned',
      links: { confusedWith?: string[]; equalTo?: string[] } = {},
    ) => ({ id, learningState, ...links }) as TaskDescriptionWithStatistics;

    const sortIds = (
      tasks: TaskDescriptionWithStatistics[],
      all: TaskDescriptionWithStatistics[],
      scheduled: TaskDescriptionWithStatistics[] = [],
    ) =>
      tasks
        .toSorted(
          learnLinkedDescriptionsTogetherSorting({
            scheduled,
            all,
            canBeScheduled: [],
            injectionMap: {},
          }),
        )
        .map((task) => task.id);

    it('sorts tasks linked to a learning task before unlinked tasks', () => {
      const learning = createTaskDescription('learning', 'learning');
      const linked = createTaskDescription('linked', 'notLearned', {
        confusedWith: ['learning'],
      });
      const unlinked = createTaskDescription('unlinked');
      const all = [learning, linked, unlinked];

      getPermutations([linked, unlinked]).forEach((permutation) =>
        expect(sortIds(permutation, all)).toEqual(['linked', 'unlinked']),
      );
    });

    it('sorts tasks linked to a scheduled task before unlinked tasks', () => {
      const scheduled = createTaskDescription('scheduled', 'notLearned');
      const linked = createTaskDescription('linked', 'notLearned', {
        equalTo: ['scheduled'],
      });
      const unlinked = createTaskDescription('unlinked');
      const all = [scheduled, linked, unlinked];

      getPermutations([linked, unlinked]).forEach((permutation) =>
        expect(sortIds(permutation, all, [scheduled])).toEqual([
          'linked',
          'unlinked',
        ]),
      );
    });

    it('ignores links to tasks that are neither learning nor scheduled', () => {
      const notLearned = createTaskDescription('notLearned', 'notLearned');
      const learned = createTaskDescription('learned', 'learned');
      const forRepeat = createTaskDescription('forRepeat', 'forRepeat');
      const a = createTaskDescription('a', 'notLearned', {
        confusedWith: ['notLearned', 'learned', 'forRepeat', 'unknown'],
        equalTo: ['notLearned', 'learned', 'forRepeat', 'unknown'],
      });
      const b = createTaskDescription('b');
      const compare = learnLinkedDescriptionsTogetherSorting({
        scheduled: [],
        all: [notLearned, learned, forRepeat, a, b],
        canBeScheduled: [],
        injectionMap: {},
      });

      expect(compare(a, b)).toBe(0);
      expect(compare(b, a)).toBe(0);
    });

    it('counts confusedWith and equalTo links together', () => {
      const learning1 = createTaskDescription('learning1', 'learning');
      const learning2 = createTaskDescription('learning2', 'learning');
      const learning3 = createTaskDescription('learning3', 'learning');
      const oneLink = createTaskDescription('oneLink', 'notLearned', {
        confusedWith: ['learning1'],
      });
      const twoLinks = createTaskDescription('twoLinks', 'notLearned', {
        confusedWith: ['learning1'],
        equalTo: ['learning2'],
      });
      const threeLinks = createTaskDescription('threeLinks', 'notLearned', {
        confusedWith: ['learning1', 'learning2'],
        equalTo: ['learning3'],
      });
      const all = [
        learning1,
        learning2,
        learning3,
        oneLink,
        twoLinks,
        threeLinks,
      ];

      getPermutations([threeLinks, oneLink, twoLinks]).forEach((permutation) =>
        expect(sortIds(permutation, all)).toEqual([
          'threeLinks',
          'twoLinks',
          'oneLink',
        ]),
      );
    });

    it('counts a task that is both learning and scheduled once per link', () => {
      const learning = createTaskDescription('learning', 'learning');
      const linked = createTaskDescription('linked', 'notLearned', {
        confusedWith: ['learning'],
      });
      const unlinked = createTaskDescription('unlinked');
      const all = [learning, linked, unlinked];

      getPermutations([linked, unlinked]).forEach((permutation) =>
        expect(sortIds(permutation, all, [learning])).toEqual([
          'linked',
          'unlinked',
        ]),
      );
    });

    it('sorts tasks with more relevant links before tasks with fewer', () => {
      const learning1 = createTaskDescription('learning1', 'learning');
      const learning2 = createTaskDescription('learning2', 'learning');
      const oneLink = createTaskDescription('oneLink', 'notLearned', {
        equalTo: ['learning1'],
      });
      const twoLinks = createTaskDescription('twoLinks', 'notLearned', {
        equalTo: ['learning1', 'learning2'],
      });
      const all = [learning1, learning2, oneLink, twoLinks];

      getPermutations([oneLink, twoLinks]).forEach((permutation) =>
        expect(sortIds(permutation, all)).toEqual(['twoLinks', 'oneLink']),
      );
    });

    it('returns 0 for tasks without links and for equal numbers of links', () => {
      const learning1 = createTaskDescription('learning1', 'learning');
      const learning2 = createTaskDescription('learning2', 'learning');
      const a = createTaskDescription('a', 'notLearned', {
        confusedWith: ['learning1'],
      });
      const b = createTaskDescription('b', 'notLearned', {
        equalTo: ['learning2'],
      });
      const c = createTaskDescription('c');
      const d = createTaskDescription('d');
      const compare = learnLinkedDescriptionsTogetherSorting({
        scheduled: [],
        all: [learning1, learning2, a, b, c, d],
        canBeScheduled: [],
        injectionMap: {},
      });

      expect(compare(a, b)).toBe(0);
      expect(compare(c, d)).toBe(0);
    });
  });
});

