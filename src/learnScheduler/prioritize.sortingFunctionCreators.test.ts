import { sortedRules } from './prioritize.sortingFunctionCreators';

describe('sortedRules', () => {
  it('check sorted rules order', () => {
    expect(sortedRules.map((rule) => rule.id)).toEqual([
      'noInstructionForKnownSubjects',
      'learnParentsAfterChildren',
      'prioritizeLearningStates',
      'instructionFirst',
      'prioritizeByRelevance',
      'learnLinkedDescriptionsTogether',
      'learnCategoriesTogether',
      'prioritizeByComplexity',
    ]);
  });
});
