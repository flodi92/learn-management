import { LearningState } from '../model';
import { Priorization } from './learnScheduler.model';
import { TaskDescriptionWithStatistics } from '../model';
import {
  computeMasteryWithResultsOfChildren,
  instructionFirst,
  learnCategoriesTogether,
  learnLinkedDescriptionsTogether,
  learnParentsAfterChildren,
  noInstructionForKnownSubjects,
  prioritizeByComplexity,
  prioritizeByRelevance,
  prioritizeLearningStates,
} from './schedulingRules';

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
      });

      expect(compare(a, b)).toBe(0);
      expect(compare(b, a)).toBe(0);
    });
  });

  describe('prioritizeLearningStatesSorting', () => {
    const prioritizeLearningStatesSorting =
      prioritizeLearningStates.sortingFunctionCreator!;
    const createTaskDescription = (id: string, learningState: LearningState) =>
      ({ id, learningState }) as TaskDescriptionWithStatistics;

    const sortIds = (tasks: TaskDescriptionWithStatistics[]) =>
      tasks
        .toSorted(prioritizeLearningStatesSorting({} as Priorization))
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
        createTaskDescription('learningForRepeat1', 'learningForRepeat'),
        createTaskDescription('forRepeat1', 'forRepeat'),
        createTaskDescription('learningForRepeat2', 'learningForRepeat'),
      ];

      expect(sortIds(tasks)).toEqual([
        'learningForRepeat1',
        'forRepeat1',
        'learningForRepeat2',
      ]);
    });

    it('returns 0 for equal learning states', () => {
      const compare = prioritizeLearningStatesSorting({} as Priorization);

      expect(
        compare(
          createTaskDescription('a', 'learned'),
          createTaskDescription('b', 'learned'),
        ),
      ).toBe(0);
    });
  });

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
      });

      expect(compare(a, b)).toBe(0);
      expect(compare(c, d)).toBe(0);
    });
  });

  describe('noInstructionForKnownSubjectsSorting', () => {
    const noInstructionForKnownSubjectsSorting =
      noInstructionForKnownSubjects.sortingFunctionCreator!;
    const createTaskDescription = (
      id: string,
      subjects?: string[],
      learningState: LearningState = 'notLearned',
      isIntroduction?: boolean,
    ) =>
      ({
        id,
        subjects,
        learningState,
        isIntroduction,
      }) as TaskDescriptionWithStatistics;

    const createCompare = (
      scheduled: TaskDescriptionWithStatistics[] = [],
      all: TaskDescriptionWithStatistics[] = scheduled,
    ) =>
      noInstructionForKnownSubjectsSorting({
        scheduled,
        all,
        canBeScheduled: [],
      });

    const sortIds = (
      tasks: TaskDescriptionWithStatistics[],
      scheduled: TaskDescriptionWithStatistics[] = [],
    ) => tasks.toSorted(createCompare(scheduled)).map((task) => task.id);

    const createIntroduction = (subjects: string[]) =>
      createTaskDescription('introduction', subjects, 'notLearned', true);

    it('sorts an introduction after tasks when all its subjects are known from scheduled tasks', () => {
      const scheduledTask = createTaskDescription(
        'scheduledTask',
        ['x', 'y'],
        'learning',
      );
      const other = createTaskDescription('other', ['z']);

      getPermutations([createIntroduction(['x', 'y']), other]).forEach(
        (permutation) =>
          expect(sortIds(permutation, [scheduledTask])).toEqual([
            'other',
            'introduction',
          ]),
      );
    });

    it('sorts an introduction with known subjects after all tasks in a larger array', () => {
      const scheduledTask = createTaskDescription(
        'scheduledTask',
        ['x'],
        'learning',
      );
      const introduction = createIntroduction(['x']);
      const otherA = createTaskDescription('otherA', ['a']);
      const otherB = createTaskDescription('otherB', ['b']);
      const otherC = createTaskDescription('otherC', ['c']);

      getPermutations([introduction, otherA, otherB, otherC]).forEach(
        (permutation) =>
          expect(sortIds(permutation, [scheduledTask]).at(-1)).toBe(
            'introduction',
          ),
      );
    });

    it('does not move an introduction when the scheduled tasks are not learned', () => {
      const scheduledTask = createTaskDescription('scheduledTask', ['x']);
      const other = createTaskDescription('other', ['z']);
      const compare = createCompare([scheduledTask]);
      const introduction = createIntroduction(['x']);

      expect(compare(introduction, other)).toBe(0);
      expect(compare(other, introduction)).toBe(0);
    });

    it('does not move an introduction when only some of its subjects are known', () => {
      const scheduledTask = createTaskDescription(
        'scheduledTask',
        ['x'],
        'learning',
      );
      const introduction = createIntroduction(['x', 'y']);
      const other = createTaskDescription('other', ['z']);
      const compare = createCompare([scheduledTask]);

      expect(compare(introduction, other)).toBe(0);
      expect(compare(other, introduction)).toBe(0);
    });

    it('returns 0 when neither task is an introduction', () => {
      const scheduledTask = createTaskDescription('scheduledTask', ['x']);
      const a = createTaskDescription('a', ['x']);
      const b = createTaskDescription('b', ['x', 'y']);

      expect(createCompare([scheduledTask])(a, b)).toBe(0);
    });
  });

  describe('instructionFirstSorting', () => {
    const instructionFirstSorting = instructionFirst.sortingFunctionCreator!;

    const createTaskDescription = (
      id: string,
      subjects?: string[],
      isIntroduction?: boolean,
    ) =>
      ({
        id,
        subjects,
        learningState: 'notLearned',
        isIntroduction,
      }) as TaskDescriptionWithStatistics;

    const compare = instructionFirstSorting({
      scheduled: [],
      all: [],
      canBeScheduled: [],
    });

    it('sorts an introduction before a task that covers all its subjects', () => {
      const introduction = createTaskDescription('introduction', ['x'], true);
      const covering = createTaskDescription('covering', ['x', 'y']);

      getPermutations([introduction, covering]).forEach((permutation) =>
        expect(permutation.toSorted(compare).map((task) => task.id)).toEqual([
          'introduction',
          'covering',
        ]),
      );
    });

    it('does not move an introduction when the other task does not cover all its subjects', () => {
      const introduction = createTaskDescription(
        'introduction',
        ['x', 'y'],
        true,
      );
      const other = createTaskDescription('other', ['x']);

      expect(compare(introduction, other)).toBe(0);
      expect(compare(other, introduction)).toBe(0);
    });

    it('returns 0 when neither task is an introduction', () => {
      const a = createTaskDescription('a', ['x']);

      const b = createTaskDescription('b', ['x', 'y']);

      expect(compare(a, b)).toBe(0);
    });
  });

  describe('prioritizeByRelevanceSorting', () => {
    const prioritizeByRelevanceSorting =
      prioritizeByRelevance.sortingFunctionCreator!;
    const createTaskDescription = (id: string, relevance?: number) =>
      ({ id, relevance }) as TaskDescriptionWithStatistics;

    const sortIds = (tasks: TaskDescriptionWithStatistics[]) =>
      tasks
        .toSorted(prioritizeByRelevanceSorting({} as Priorization))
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
      const compare = prioritizeByRelevanceSorting({} as Priorization);

      expect(
        compare(createTaskDescription('a', 2), createTaskDescription('b', 2)),
      ).toBe(0);
    });
  });

  describe('prioritizeByComplexitySorting', () => {
    const prioritizeByComplexitySorting =
      prioritizeByComplexity.sortingFunctionCreator!;
    const createTaskDescription = (id: string, complexity?: number) =>
      ({ id, complexity }) as TaskDescriptionWithStatistics;

    const sortIds = (tasks: TaskDescriptionWithStatistics[]) =>
      tasks
        .toSorted(prioritizeByComplexitySorting({} as Priorization))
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
      const compare = prioritizeByComplexitySorting({} as Priorization);

      expect(
        compare(createTaskDescription('a', 2), createTaskDescription('b', 2)),
      ).toBe(0);
    });
  });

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
      });

      expect(compare(a, b)).toBeGreaterThan(0);
      expect(compare(c, d)).toBeLessThan(0);
    });
  });

  describe('computeMasteryWithResultsOfChildren.selectResults', () => {
    const selectResults = computeMasteryWithResultsOfChildren.selectResults!;

    it('ignores task descriptions without results', () => {
      const taskDescriptionsMap = {
        known: { id: 'known', children: [] },
        withoutResult: { id: 'withoutResult', children: [] },
      };

      const knownResult = { id: 'known', correctness: 1, timestamp: 1 };

      expect(selectResults([knownResult], taskDescriptionsMap)).toEqual({
        known: [knownResult],
      });
    });

    it('includes children results in the parent results', () => {
      const taskDescriptionsMap = {
        parent: { id: 'parent', children: ['child'] },
        child: { id: 'child', children: [] },
      };

      const parentResult = { id: 'parent', correctness: 1, timestamp: 1 };
      const childResult = { id: 'child', correctness: 0.5, timestamp: 2 };

      expect(
        selectResults([parentResult, childResult], taskDescriptionsMap),
      ).toEqual({
        parent: [parentResult, childResult],
        child: [childResult],
      });
    });
  });
});
