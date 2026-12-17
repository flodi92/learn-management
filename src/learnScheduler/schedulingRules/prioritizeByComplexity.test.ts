import { TaskDescriptionWithStatistics } from '../../model';
import { Priorization } from '../learnScheduler.model';
import { prioritizeByComplexity } from './prioritizeByComplexity';

describe('prioritize.sortingFunctionCreators', () => {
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
});

