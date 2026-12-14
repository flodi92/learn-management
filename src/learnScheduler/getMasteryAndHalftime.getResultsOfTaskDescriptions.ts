import { isNotUndefined } from '../utils';
import { schedulingRules } from './schedulingRules';

export const getResultsOfTaskDescriptions = schedulingRules
  .map((rule) => rule.selectResults)
  .find(isNotUndefined)!;
