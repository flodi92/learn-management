import { TaskDescription, TimedResult } from '../../model';
import { computeTaskDescriptionsStatistics } from './overview.computeTaskDescriptionsStatistics';
import { convertDayToTimestamp } from '../../utils';
import { getTaskDescriptionsWithChildren } from '../../learnScheduler/learnScheduler.utils/getTaskDescriptionsWithChildren';

describe('computeTaskDescriptionsStatistics', () => {
  it('uses the scheduler memory model and learning states of the results of each taskDescription', () => {
    const tasks: TaskDescription[] = [
      { id: 'parent' },
      { id: 'child', parents: ['parent'] },
      { id: 'learning' },
      { id: 'dropped' },
      { id: 'new' },
    ];
    const taskDescriptionWithChildrenMapping =
      getTaskDescriptionsWithChildren(tasks);
    const results: TimedResult[] = [
      ...[0, 1, 3, 7].map((day) => ({
        id: 'child',
        timestamp: convertDayToTimestamp(day),
        correctness: 1,
      })),
      { id: 'child', timestamp: convertDayToTimestamp(8), correctness: 0 },
      { id: 'learning', timestamp: convertDayToTimestamp(14), correctness: 1 },
      { id: 'dropped', timestamp: convertDayToTimestamp(0), correctness: 1 },
      { id: 'new', timestamp: convertDayToTimestamp(16), correctness: 1 },
    ];
    const items = Object.fromEntries(
      computeTaskDescriptionsStatistics(
        taskDescriptionWithChildrenMapping,
        results,
        convertDayToTimestamp(15),
        (id) => `Label ${id}`,
      ).map(([id, task, statistics]) => {
        expect(task).toBe(taskDescriptionWithChildrenMapping[id]);
        return [id, statistics];
      }),
    );

    // Only taskDescriptions with direct results get children results aggregated
    expect(items.parent).toMatchObject({
      id: 'parent',
      label: 'Label parent',
      learningState: 'notLearned',
      numberOfRepetitions: 0,
      lastRepetitionBefore: Infinity,
      lastCorrectness: undefined,
    });
    expect(items.parent.mastery).toBe(0);
    expect(items.parent.lastMastery).toBeUndefined();
    expect(items.child).toMatchObject({
      id: 'child',
      label: 'Label child',
      learningState: 'learningForRepeat',
      numberOfRepetitions: 5,
      lastRepetitionBefore: convertDayToTimestamp(7),
      lastCorrectness: 0,
    });
    expect(items.child.mastery).toBeCloseTo(0.3928);
    expect(items.child.lastMastery).toBeCloseTo(0.8381);
    expect(items.learning.learningState).toBe('learningForRepeat');
    expect(items.dropped.learningState).toBe('learningForRepeat');
    expect(items.dropped.lastRepetitionBefore).toBe(convertDayToTimestamp(15));
    expect(items.new).toMatchObject({
      learningState: 'notLearned',
      numberOfRepetitions: 0,
      mastery: 0,
      lastRepetitionBefore: Infinity,
    });
  });

  it('reports learnt states before and after the recall threshold', () => {
    const tasks = [{ id: 'a' }];
    const taskDescriptionWithChildrenMapping =
      getTaskDescriptionsWithChildren(tasks);
    const results = [...Array(10).keys()].map((day) => ({
      id: 'a',
      timestamp: convertDayToTimestamp(day),
      correctness: 1,
    }));
    expect(
      computeTaskDescriptionsStatistics(
        taskDescriptionWithChildrenMapping,
        results,
        convertDayToTimestamp(9),
        (id) => id,
      )[0][2].learningState,
    ).toBe('learning');
    expect(
      computeTaskDescriptionsStatistics(
        taskDescriptionWithChildrenMapping,
        results,
        convertDayToTimestamp(40),
        (id) => id,
      )[0][2].learningState,
    ).toBe('notLearned');
  });

  it('lists the examinations counted as repetitions, the most recent first, with the confusions as labels', () => {
    const tasks: TaskDescription[] = [
      { id: 'a' },
      { id: 'b' },
      { id: 'c', parents: ['a'] },
    ];
    const taskDescriptionWithChildrenMapping =
      getTaskDescriptionsWithChildren(tasks);
    const results: TimedResult[] = [
      { id: 'a', timestamp: convertDayToTimestamp(1), correctness: 1 },
      {
        id: 'a',
        timestamp: convertDayToTimestamp(5),
        correctness: 0,
        wasConfusedWith: ['b', 'removed'],
      },
      { id: 'c', timestamp: convertDayToTimestamp(7.5), correctness: 1 },
    ];
    const items = Object.fromEntries(
      computeTaskDescriptionsStatistics(
        taskDescriptionWithChildrenMapping,
        results,
        convertDayToTimestamp(10),
        (id) => `Label ${id}`,
      ).map(([id, , statistics]) => [id, statistics]),
    );

    // The result of c is inherited by its parent a
    expect(items.a.examinations).toEqual([
      {
        examinedBefore: convertDayToTimestamp(2.5),
        correctness: 1,
        wasConfusedWith: [],
        result: results[2],
      },
      {
        examinedBefore: convertDayToTimestamp(5),
        correctness: 0,
        // The id of a taskDescription that does not exist anymore has no label
        wasConfusedWith: ['Label b', 'removed'],
        result: results[1],
      },
      {
        examinedBefore: convertDayToTimestamp(9),
        correctness: 1,
        wasConfusedWith: [],
        result: results[0],
      },
    ]);
    expect(items.a.examinations).toHaveLength(items.a.numberOfRepetitions);
    expect(items.c.examinations).toEqual([
      {
        examinedBefore: convertDayToTimestamp(2.5),
        correctness: 1,
        wasConfusedWith: [],
        result: results[2],
      },
    ]);
  });
});
