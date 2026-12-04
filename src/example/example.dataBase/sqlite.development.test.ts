import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { millisecondsPerDay } from '../../utils.constants';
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

  it('shifts all timestamps back by the given number of days', () => {
    dataBase.saveData([
      { id: 'a', timestamp: 3 * millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 5 * millisecondsPerDay, correctness: 0 },
    ]);
    development.shiftAllDatesBack(2);
    expect(dataBase.loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 3 * millisecondsPerDay, correctness: 0 },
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

  it('throws when no result matches the task description and timestamp', () => {
    dataBase.saveData([{ id: 'a', timestamp: 1, correctness: 1 }]);
    expect(() => development.changeResultCorrectness('a', 2, 0)).toThrow();
    expect(() => development.changeResultTimestamp('b', 1, 2)).toThrow();
  });
});
