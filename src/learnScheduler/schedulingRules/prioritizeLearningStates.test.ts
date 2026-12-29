import { LearningState, TaskDescriptionWithStatistics } from '../../model';
import { Priorization } from '../learnScheduler.model';
import { prioritizeLearningStates } from './prioritizeLearningStates';

describe('prioritize.sortingFunctionCreators', () => {
  describe.skip('prioritizeLearningStatesSorting', () => {
    // @todo fix
    const prioritizeLearningStatesSorting =
      prioritizeLearningStates.sortingFunctionCreator!;
    const createTaskDescription = (id: string, learningState: LearningState) =>
      ({ id, learningState }) as TaskDescriptionWithStatistics;

    const sortIds = (tasks: TaskDescriptionWithStatistics[]) =>
      tasks
        .toSorted(prioritizeLearningStatesSorting({} as Priorization))
        .map((task) => task.id);

    it('sorts notLearned before learning before learned', () => {
      const tasks = [
        createTaskDescription('learning1', 'learning'),
        createTaskDescription('notLearned1', 'notLearned'),
        createTaskDescription('learned1', 'learned'),
      ];

      expect(sortIds(tasks)).toEqual(['notLearned1', 'learning1', 'learned1']);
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
        'notLearned1',
        'notLearned2',
        'learning1',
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
});
