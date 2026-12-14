import { isNotUndefined } from '../utils';
import { schedulingRules } from './schedulingRules';

describe('getMastery.getResultsOfTaskDescriptions', () => {
  it('has only one rule with selectResults', () => {
    const actual = schedulingRules
      .map((rule) => rule.selectResults)
      .filter(isNotUndefined).length;
    expect(actual).toEqual(1);
  });
});
