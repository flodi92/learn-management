import { isNotUndefined } from '../../utils';
import { schedulingRules } from './schedulingRules.compilations';

describe('schedulingRules', () => {
  it('fulfils priority constrains', () => {
    const indexOfId = Object.fromEntries(
      schedulingRules.map((rule, idx) => [rule.id, idx]),
    );

    schedulingRules.forEach((rule, idx) => {
      (rule.hasLessPriorityThan ?? []).forEach((lessPriorityId) => {
        expect(
          idx,
          `"${rule.id}" has less priority than "${lessPriorityId}" and should have a higher index`,
        ).toBeGreaterThan(indexOfId[lessPriorityId]);
      });
    });
  });
});

describe('getResultsOfTaskDescriptions', () => {
  it('has only one rule with selectResults', () => {
    const actual = schedulingRules
      .map((rule) => rule.selectResults)
      .filter(isNotUndefined).length;
    expect(actual).toEqual(1);
  });
});
