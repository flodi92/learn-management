import { sortedRulesWithSortingFunctionCreator } from './prioritize.functionCreators';

describe('sortedRulesWithSortingFunctionCreator', () => {
  it('check sorted rules order', () => {
    expect(
      sortedRulesWithSortingFunctionCreator.map((rule) => rule.id),
    ).toEqual([
      'noIntroductionByRegularScheduling',
      'learnParentsAfterChildren',
      'prioritizeLearningStates',
      'prioritizeByRelevance',
      'learnLinkedDescriptionsTogether',
      'learnCategoriesTogether',
      'prioritizeByComplexity',
    ]);
  });
});
