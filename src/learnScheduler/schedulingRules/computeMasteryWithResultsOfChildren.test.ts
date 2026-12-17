import { computeMasteryWithResultsOfChildren } from './computeMasteryWithResultsOfChildren';

describe('prioritize.sortingFunctionCreators', () => {
  describe('computeMasteryWithResultsOfChildren.selectResults', () => {
    const selectResults = computeMasteryWithResultsOfChildren.selectResults!;

    it('ignores task descriptions without results', () => {
      const taskDescriptionsMap = {
        known: { id: 'known', children: [] },
        withoutResult: { id: 'withoutResult', children: [] },
      };

      const knownResult = { id: 'known', correctness: 1, timestamp: 1 };

      expect(selectResults([knownResult], taskDescriptionsMap)).toEqual({
        known: [knownResult],
      });
    });

    it('includes children results in the parent results', () => {
      const taskDescriptionsMap = {
        parent: { id: 'parent', children: ['child'] },
        child: { id: 'child', children: [] },
      };

      const parentResult = { id: 'parent', correctness: 1, timestamp: 1 };
      const childResult = { id: 'child', correctness: 0.5, timestamp: 2 };

      expect(
        selectResults([parentResult, childResult], taskDescriptionsMap),
      ).toEqual({
        parent: [parentResult, childResult],
        child: [childResult],
      });
    });
  });
});

