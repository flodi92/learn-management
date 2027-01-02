import {
  SchedulingRule,
  TaskDescriptionWithChildren,
} from '../learnScheduler.model';

export const noIntroductionByRegularScheduling: SchedulingRule = {
  id: 'noIntroductionByRegularScheduling',
  filterFunctionCreator: () => (description: TaskDescriptionWithChildren) =>
    !description.isIntroduction,
};
