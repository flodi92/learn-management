import { SchedulingRule } from '../learnScheduler.model';

export const noIntroductionByRegularScheduling: SchedulingRule = {
  id: 'noIntroductionByRegularScheduling',
  sortingFunctionCreator: () => (a, b) =>
    a.isIntroduction ? 1 : b.isIntroduction ? -1 : 0,
};

