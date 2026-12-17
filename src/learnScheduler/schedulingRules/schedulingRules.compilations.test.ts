import { isNotUndefined } from '../../utils';
import { sortedRulesWithSortingFunctionCreator } from './schedulingRules.compilations';
import { schedulingRules } from './schedulingRules.compilations';

describe('sortedRulesWithSortingFunctionCreator', () => {
  it('check sorted rules order', () => {
    expect(
      sortedRulesWithSortingFunctionCreator.map((rule) => rule.id),
    ).toEqual([
      'noIntroductionByRegularScheduling',
      'learnChildrenAfterParents',
      'prioritizeLearningStates',
      'prioritizeByRelevance',
      'learnLinkedDescriptionsTogether',
      'learnCategoriesTogether',
      'prioritizeByComplexity',
    ]);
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
