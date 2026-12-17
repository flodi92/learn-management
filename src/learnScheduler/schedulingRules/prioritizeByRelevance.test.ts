import { TaskDescriptionWithStatistics } from '../../model';
import { Priorization } from '../learnScheduler.model';
import { prioritizeByRelevance } from './prioritizeByRelevance';

describe('prioritize.sortingFunctionCreators', () => {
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
});

