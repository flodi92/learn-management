import { TaskDescription } from '../../model';
import { getTaskDescriptionsWithChildren } from './getTaskDescriptionsWithChildren';

describe('getTaskDescriptionsWithChildren', () => {
  it('uses task description ids as map keys for arrays', () => {
    const taskDescriptions: TaskDescription[] = [
      { id: 'a' },
      { id: 'b', parents: ['a'] },
    ];

    const result = getTaskDescriptionsWithChildren(taskDescriptions);

    console.log(JSON.stringify(result));

    // expect(Object.keys(result).sort()).toEqual(['a', 'b']);
    expect(result.a.children).toEqual(['b']);
    expect(result.b.children).toEqual([]);
  });
});
