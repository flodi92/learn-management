import { LearningState } from '../../model';
import { SchedulingRule } from '../learnScheduler.model';

export const prioritizeLearningStates: SchedulingRule = {
  id: 'prioritizeLearningStates',
  hasLessPriorityThan: ['injectIntroductionsForNewSubjects'],
  sortingFunctionCreator: () => {
    const learningStateValues: Record<LearningState, number> = {
      learningForRepeat: 2,
      forRepeat: 2,
      notLearned: 1,
      learning: 0,
      learned: 0,
    };
    return (a, b): number => {
      const buffer =
        learningStateValues[b.learningState] -
        learningStateValues[a.learningState];

      if (buffer !== 0) {
        return buffer;
      }

      // return a.numberOfRepetitions - b.numberOfRepetitions;
      return 0;
    };
  },
  maximizeTowards1: {
    scheduledOfLearning: ({ scheduled, all }) =>
      scheduled.length /
      all.filter(
        (d) =>
          d.learningState === 'learning' ||
          d.learningState === 'learningForRepeat',
      ).length,

    learningOfScheduled: ({ scheduled, all }) =>
      all.filter(
        (d) =>
          d.learningState === 'learning' ||
          d.learningState === 'learningForRepeat',
      ).length / scheduled.length,

    scheduledForRepeatOfAllForRepeat: ({ scheduled, all }) => {
      const scheduledForRepeat = scheduled.filter(
        (d) => d.learningState === 'forRepeat',
      ).length;
      const allForRepeat = all.filter(
        (d) => d.learningState === 'forRepeat',
      ).length;

      return scheduledForRepeat / allForRepeat;
    },
  },
  keep0: {
    learnedScheduledOfScheduled: ({ scheduled }) =>
      scheduled.filter((d) => d.learningState === 'learned').length /
      scheduled.length,
  },
};
