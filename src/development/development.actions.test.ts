import { millisecondsPerDay, millisecondsPerMinute } from '../utils.constants';
import { Development } from './development';
import { DevelopmentActions } from './development.actions';

describe('DevelopmentActions', () => {
  const now = 100 * millisecondsPerDay;
  const result = {
    id: 'a',
    timestamp: 10 * millisecondsPerDay,
    correctness: 1,
  };
  let development: { [Key in keyof Development]: ReturnType<typeof vi.fn> };
  let reloadData: ReturnType<typeof vi.fn>;
  let actions: DevelopmentActions;

  beforeEach(() => {
    development = {
      shiftAllTimestampsBack: vi.fn(),
      insertResult: vi.fn(),
      changeResultCorrectness: vi.fn(),
      deleteResult: vi.fn(),
      changeResultTimestamp: vi.fn(),
    };
    reloadData = vi.fn();
    actions = new DevelopmentActions(development, reloadData, () => now);
  });

  it('shifts all timestamps back by the timespan and reloads the data', () => {
    actions.shiftAllDatesBack(36 * 60 * millisecondsPerMinute);
    expect(development.shiftAllTimestampsBack).toHaveBeenCalledWith(
      36 * 60 * millisecondsPerMinute,
    );
    expect(reloadData).toHaveBeenCalledTimes(1);
  });

  it('inserts a correct result with the timestamp of the given one', () => {
    const inserted = actions.executeResultCommand(
      { ...result, correctness: 0 },
      { type: 'insertResult' },
    );
    expect(development.insertResult).toHaveBeenCalledWith(
      'a',
      result.timestamp,
      1,
    );
    expect(inserted).toEqual({
      id: 'a',
      timestamp: result.timestamp,
      correctness: 1,
    });
    expect(reloadData).toHaveBeenCalledTimes(1);
  });

  it('inserts a correct result with the current time for a taskDescription', () => {
    const inserted = actions.insertResultNow('b');
    expect(development.insertResult).toHaveBeenCalledWith('b', now, 1);
    expect(inserted).toEqual({ id: 'b', timestamp: now, correctness: 1 });
    expect(reloadData).toHaveBeenCalledTimes(1);
  });

  it.each([
    [1, 0],
    [0.6, 0],
    [0.5, 1],
    [0.3, 1],
    [0, 1],
  ])('toggles a correctness of %s to %s', (correctness, toggled) => {
    const changed = actions.executeResultCommand(
      { ...result, correctness },
      { type: 'toggleCorrectness' },
    );
    expect(development.changeResultCorrectness).toHaveBeenCalledWith(
      'a',
      result.timestamp,
      toggled,
    );
    expect(changed).toEqual({ ...result, correctness: toggled });
    expect(reloadData).toHaveBeenCalledTimes(1);
  });

  it('sets the correctness of the result', () => {
    const changed = actions.executeResultCommand(result, {
      type: 'changeCorrectness',
      correctness: 0.3,
    });
    expect(development.changeResultCorrectness).toHaveBeenCalledWith(
      'a',
      result.timestamp,
      0.3,
    );
    expect(changed).toEqual({ ...result, correctness: 0.3 });
  });

  it('moves the result to the given time before now', () => {
    const changed = actions.executeResultCommand(result, {
      type: 'changeTimestamp',
      millisecondsBeforeNow: 8 * millisecondsPerDay,
    });
    const timestamp = 92 * millisecondsPerDay;
    expect(development.changeResultTimestamp).toHaveBeenCalledWith(
      'a',
      result.timestamp,
      timestamp,
    );
    expect(changed).toEqual({ ...result, timestamp });
  });

  it('deletes the result', () => {
    const changed = actions.executeResultCommand(result, {
      type: 'deleteResult',
    });
    expect(development.deleteResult).toHaveBeenCalledWith(
      'a',
      result.timestamp,
    );
    expect(changed).toBeUndefined();
    expect(reloadData).toHaveBeenCalled();
  });

  it('does not reload the data if the manipulation fails', () => {
    development.changeResultCorrectness.mockImplementation(() => {
      throw new Error('No result found');
    });
    expect(() =>
      actions.executeResultCommand(result, { type: 'toggleCorrectness' }),
    ).toThrow('No result found');
    expect(reloadData).not.toHaveBeenCalled();
  });
});
