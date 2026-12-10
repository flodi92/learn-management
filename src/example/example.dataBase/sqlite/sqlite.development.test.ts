import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { millisecondsPerDay } from '../../../utils.constants';
import { SQLiteDataBase } from './sqlite.dataBase';
import { SQLiteDevelopment } from './sqlite.development';

describe('SQLiteDevelopment', () => {
  let directory: string;
  let dataBase: SQLiteDataBase;
  let development: SQLiteDevelopment;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'sqlite-development-'));
    dataBase = new SQLiteDataBase(join(directory, 'results.sqlite'));
    development = new SQLiteDevelopment(dataBase.path);
  });

  afterEach(() => {
    development.close();
    dataBase.close();
    rmSync(directory, { recursive: true });
  });

  it('shifts all timestamps back by the given timespan', () => {
    dataBase.saveData([
      { id: 'a', timestamp: 3 * millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 5 * millisecondsPerDay, correctness: 0 },
    ]);
    development.shiftAllTimestampsBack(2 * millisecondsPerDay);
    expect(dataBase.loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 3 * millisecondsPerDay, correctness: 0 },
    ]);
  });

  it('rounds a fractional timespan to whole milliseconds', () => {
    dataBase.saveData([{ id: 'a', timestamp: 100_000, correctness: 1 }]);
    development.shiftAllTimestampsBack(36_000.4);
    expect(dataBase.loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: 64_000, correctness: 1 },
    ]);
  });

  it('inserts a result that is loaded in timestamp order', () => {
    dataBase.saveData([{ id: 'a', timestamp: 2, correctness: 1 }]);
    development.insertResult('b', 1, 0.5);
    expect(dataBase.loadSaveData()).toStrictEqual([
      { id: 'b', timestamp: 1, correctness: 0.5 },
      { id: 'a', timestamp: 2, correctness: 1 },
    ]);
  });

  it('changes the correctness of the matching result only', () => {
    dataBase.saveData([
      { id: 'a', timestamp: 1, correctness: 1 },
      { id: 'a', timestamp: 2, correctness: 1 },
      { id: 'b', timestamp: 1, correctness: 1 },
    ]);
    development.changeResultCorrectness('a', 2, 0);
    expect(dataBase.loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: 1, correctness: 1 },
      { id: 'b', timestamp: 1, correctness: 1 },
      { id: 'a', timestamp: 2, correctness: 0 },
    ]);
  });

  it('changes the timestamp of the matching result only', () => {
    dataBase.saveData([
      { id: 'a', timestamp: 1, correctness: 1 },
      { id: 'b', timestamp: 1, correctness: 1 },
    ]);
    development.changeResultTimestamp('a', 1, 3);
    expect(dataBase.loadSaveData()).toStrictEqual([
      { id: 'b', timestamp: 1, correctness: 1 },
      { id: 'a', timestamp: 3, correctness: 1 },
    ]);
  });

  it('changes only the newest of results with equal id and timestamp', () => {
    dataBase.saveData([
      { id: 'a', timestamp: 1, correctness: 0 },
      { id: 'a', timestamp: 1, correctness: 0.2 },
    ]);
    development.changeResultCorrectness('a', 1, 1);
    expect(
      dataBase.loadSaveData().map(({ correctness }) => correctness),
    ).toEqual([0, 1]);
    development.changeResultTimestamp('a', 1, 5);
    expect(dataBase.loadSaveData().map(({ timestamp }) => timestamp)).toEqual([
      1, 5,
    ]);
  });

  it('deletes only the newest of results with equal id and timestamp', () => {
    dataBase.saveData([
      { id: 'a', timestamp: 1, correctness: 0 },
      { id: 'a', timestamp: 1, correctness: 0.2 },
      { id: 'b', timestamp: 1, correctness: 1 },
    ]);
    development.deleteResult('a', 1);
    expect(dataBase.loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: 1, correctness: 0 },
      { id: 'b', timestamp: 1, correctness: 1 },
    ]);
  });

  it('throws when no result matches the task description and timestamp', () => {
    dataBase.saveData([{ id: 'a', timestamp: 1, correctness: 1 }]);
    expect(() => development.changeResultCorrectness('a', 2, 0)).toThrow();
    expect(() => development.changeResultTimestamp('b', 1, 2)).toThrow();
    expect(() => development.deleteResult('a', 2)).toThrow();
  });
});
