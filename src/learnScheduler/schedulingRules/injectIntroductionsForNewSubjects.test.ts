import { LearningState, TaskDescriptionWithStatistics } from '../../model';
import { injectIntroductionsForNewSubjects } from './injectIntroductionsForNewSubjects';

describe('prioritize.sortingFunctionCreators', () => {
  describe('injectIntroductionsForNewSubjectsInjection', () => {
    const injectIntroductionsForNewSubjectsInjection =
      injectIntroductionsForNewSubjects.injectionFunctionCreator!;
    const createTaskDescription = (
      id: string,
      learningState: LearningState = 'notLearned',
      subjects?: string[],
      isIntroduction = false,
    ) =>
      ({
        id,
        learningState,
        subjects,
        isIntroduction,
      }) as TaskDescriptionWithStatistics;

    const createInjection = (
      all: TaskDescriptionWithStatistics[],
      scheduled: TaskDescriptionWithStatistics[] = [],
    ) =>
      injectIntroductionsForNewSubjectsInjection({
        scheduled,
        all,
        canBeScheduled: [],
        injectionMap: {},
      });

    it('injects an introduction when a task contains a new subject', () => {
      const introduction = createTaskDescription(
        'introduction',
        'notLearned',
        ['new'],
        true,
      );
      const known = createTaskDescription('known', 'learned', ['known']);
      const candidate = createTaskDescription('candidate', 'notLearned', [
        'known',
        'new',
      ]);

      expect(
        createInjection([introduction, known, candidate])(candidate),
      ).toEqual([introduction]);
    });

    it('does not inject when subjects are already known or scheduled', () => {
      const introKnown = createTaskDescription(
        'introKnown',
        'notLearned',
        ['known'],
        true,
      );
      const introScheduled = createTaskDescription(
        'introScheduled',
        'notLearned',
        ['scheduled'],
        true,
      );
      const known = createTaskDescription('known', 'learned', ['known']);
      const scheduled = createTaskDescription('scheduled', 'notLearned', [
        'scheduled',
      ]);
      const candidate = createTaskDescription('candidate', 'notLearned', [
        'known',
        'scheduled',
      ]);

      expect(
        createInjection(
          [introKnown, introScheduled, known, scheduled, candidate],
          [scheduled],
        )(candidate),
      ).toEqual([]);
    });

    it('treats a subject as new when it only appears in not learned tasks', () => {
      const introduction = createTaskDescription(
        'introduction',
        'notLearned',
        ['new'],
        true,
      );
      const notLearned = createTaskDescription('notLearned', 'notLearned', [
        'new',
      ]);
      const candidate = createTaskDescription('candidate', 'notLearned', [
        'new',
      ]);

      expect(
        createInjection([introduction, notLearned, candidate])(candidate),
      ).toEqual([introduction]);
    });

    it('injects every matching introduction for a new subject', () => {
      const first = createTaskDescription('first', 'notLearned', ['new'], true);
      const second = createTaskDescription(
        'second',
        'notLearned',
        ['new', 'other'],
        true,
      );
      const candidate = createTaskDescription('candidate', 'notLearned', [
        'new',
      ]);

      expect(createInjection([first, second, candidate])(candidate)).toEqual([
        first,
        second,
      ]);
    });

    it('injects an introduction for every new subject', () => {
      const first = createTaskDescription('first', 'notLearned', ['a'], true);
      const second = createTaskDescription('second', 'notLearned', ['b'], true);
      const candidate = createTaskDescription('candidate', 'notLearned', [
        'a',
        'b',
      ]);

      expect(createInjection([first, second, candidate])(candidate)).toEqual([
        first,
        second,
      ]);
    });
  });
});
