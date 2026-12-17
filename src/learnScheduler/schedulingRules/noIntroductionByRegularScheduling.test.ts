import { TaskDescriptionWithStatistics } from '../../model';
import { Priorization } from '../learnScheduler.model';
import { noIntroductionByRegularScheduling } from './noIntroductionByRegularScheduling';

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
  describe('noIntroductionByRegularSchedulingSorting', () => {
    const noIntroductionByRegularSchedulingSorting =
      noIntroductionByRegularScheduling.sortingFunctionCreator!;
    const createTaskDescription = (id: string, isIntroduction = false) =>
      ({
        id,
        learningState: 'notLearned',
        isIntroduction,
      }) as TaskDescriptionWithStatistics;

    const sortIds = (tasks: TaskDescriptionWithStatistics[]) =>
      tasks
        .toSorted(noIntroductionByRegularSchedulingSorting({} as Priorization))
        .map((task) => task.id);

    it('sorts introduction tasks after regular tasks', () => {
      const regular1 = createTaskDescription('regular1');
      const regular2 = createTaskDescription('regular2');
      const introduction = createTaskDescription('introduction', true);

      getPermutations([regular1, regular2, introduction]).forEach(
        (permutation) => {
          expect(sortIds(permutation).at(-1)).toBe('introduction');
        },
      );
    });

    it('orders regular tasks before introduction tasks', () => {
      const compare = noIntroductionByRegularSchedulingSorting(
        {} as Priorization,
      );

      expect(
        compare(
          createTaskDescription('introductionA', true),
          createTaskDescription('regularB'),
        ),
      ).toBe(1);
      expect(
        compare(
          createTaskDescription('regularA'),
          createTaskDescription('b', true),
        ),
      ).toBe(-1);
      expect(
        compare(
          createTaskDescription('regularA'),
          createTaskDescription('regularB'),
        ),
      ).toBe(0);
    });
  });
});

