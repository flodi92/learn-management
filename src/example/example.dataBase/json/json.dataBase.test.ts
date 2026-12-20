import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { millisecondsPerDay } from '../../../utils.constants';
import { JSONDataBase } from './json.dataBase';

describe('JSONDataBase', () => {
  let directory: string;
  let path: string;
  let database: JSONDataBase;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(1000 * millisecondsPerDay));
    directory = mkdtempSync(join(tmpdir(), 'json-development-'));
    path = join(directory, 'results.json');
    database = new JSONDataBase(path);
  });

  afterEach(() => {
    database.close();
    rmSync(directory, { recursive: true });
    vi.useRealTimers();
  });

  it('saves and loads results with and without wasConfusedWith', () => {
    const saveData = [
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
      {
        id: 'b',
        timestamp: 2 * millisecondsPerDay,
        correctness: 0,
        wasConfusedWith: ['c', 'd'],
      },
    ];
    database.saveData(saveData);
    expect(database.loadSaveData()).toStrictEqual(saveData);
    database.close();
  });

  it('creates a missing file and loads no results from it', () => {
    expect(existsSync(path)).toBe(true);
    expect(database.loadSaveData()).toStrictEqual([]);
  });

  it('reads an existing file and treats an empty file as having no results', () => {
    database.saveData([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
    ]);
    expect(database.loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
    ]);
    writeFileSync(path, '');
    expect(database.loadSaveData()).toStrictEqual([]);
  });

  it('loads results ordered by timestamp, keeping the saved order for ties', () => {
    // const development = new JSONDataBase(join(directory, 'results.json'));
    database.saveData([
      { id: 'a', timestamp: 2 * millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 1 * millisecondsPerDay, correctness: 1 },
      { id: 'c', timestamp: 2 * millisecondsPerDay, correctness: 1 },
    ]);
    expect(database.loadSaveData().map(({ id }) => id)).toEqual([
      'b',
      'a',
      'c',
    ]);
  });

  it('shifts all timestamps back by the given timespan', () => {
    database.saveData([
      { id: 'a', timestamp: 3 * millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 5 * millisecondsPerDay, correctness: 0 },
    ]);
    database.shiftAllTimestampsBack(2 * millisecondsPerDay);
    expect(database.loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 3 * millisecondsPerDay, correctness: 0 },
    ]);
  });

  it('rounds a fractional timespan to whole milliseconds', () => {
    const storageResolution = millisecondsPerDay / 100_000;

    database.saveData([
      { id: 'a', timestamp: 5 * millisecondsPerDay, correctness: 1 },
    ]);
    database.shiftAllTimestampsBack(42 * storageResolution + 0.4);
    expect(database.loadSaveData()).toStrictEqual([
      {
        id: 'a',
        timestamp: 5 * millisecondsPerDay - 42 * storageResolution,
        correctness: 1,
      },
    ]);
  });

  it('inserts a result that is loaded in timestamp order', () => {
    database.saveData([
      { id: 'a', timestamp: 2 * millisecondsPerDay, correctness: 1 },
    ]);
    database.insertResult('b', 1 * millisecondsPerDay, 0.5);
    expect(database.loadSaveData()).toStrictEqual([
      { id: 'b', timestamp: 1 * millisecondsPerDay, correctness: 0.5 },
      { id: 'a', timestamp: 2 * millisecondsPerDay, correctness: 1 },
    ]);
  });

  it('changes the correctness of the matching result only', () => {
    database.saveData([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
      { id: 'a', timestamp: 2 * millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 1 * millisecondsPerDay, correctness: 1 },
    ]);
    database.changeResultCorrectness('a', 2 * millisecondsPerDay, 0);
    expect(database.loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 1 * millisecondsPerDay, correctness: 1 },
      { id: 'a', timestamp: 2 * millisecondsPerDay, correctness: 0 },
    ]);
  });

  it('changes the timestamp of the matching result only', () => {
    database.saveData([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 1 * millisecondsPerDay, correctness: 1 },
    ]);
    database.changeResultTimestamp(
      'a',
      1 * millisecondsPerDay,
      3 * millisecondsPerDay,
    );
    expect(database.loadSaveData()).toStrictEqual([
      { id: 'b', timestamp: 1 * millisecondsPerDay, correctness: 1 },
      { id: 'a', timestamp: 3 * millisecondsPerDay, correctness: 1 },
    ]);
  });

  it('changes only the newest of results with equal id and timestamp', () => {
    database.saveData([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 0 },
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 0.2 },
    ]);
    database.changeResultCorrectness('a', 1 * millisecondsPerDay, 1);
    expect(
      database.loadSaveData().map(({ correctness }) => correctness),
    ).toEqual([0, 1]);
    database.changeResultTimestamp(
      'a',
      1 * millisecondsPerDay,
      5 * millisecondsPerDay,
    );
    expect(database.loadSaveData().map(({ timestamp }) => timestamp)).toEqual([
      1 * millisecondsPerDay,
      5 * millisecondsPerDay,
    ]);
  });

  it('deletes only the newest of results with equal id and timestamp', () => {
    database.saveData([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 0 },
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 0.2 },
      { id: 'b', timestamp: 1 * millisecondsPerDay, correctness: 1 },
    ]);
    database.deleteResult('a', 1 * millisecondsPerDay);
    expect(database.loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 0 },
      { id: 'b', timestamp: 1 * millisecondsPerDay, correctness: 1 },
    ]);
  });

  it('throws when no result matches the task description and timestamp', () => {
    database.saveData([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
    ]);
    expect(() =>
      database.changeResultCorrectness('a', 2 * millisecondsPerDay, 0),
    ).toThrow();
    expect(() =>
      database.changeResultTimestamp(
        'b',
        1 * millisecondsPerDay,
        2 * millisecondsPerDay,
      ),
    ).toThrow();
    expect(() => database.deleteResult('a', 2 * millisecondsPerDay)).toThrow();
  });
});
