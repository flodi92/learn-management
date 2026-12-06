import { FilterFunction } from './learnScheduler.model';

const learningStateFilter: FilterFunction = (taskDescriptions) =>
  taskDescriptions.filter(
    (description) => description.learningState !== 'learned',
  );

export const filterFunctions = [learningStateFilter];
