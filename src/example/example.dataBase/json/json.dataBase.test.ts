import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { millisecondsPerDay } from '../../../utils.constants';
import { JSONDataBase } from './json.dataBase';

describe('JSONDataBase', () => {
  let directory: string;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(100 * millisecondsPerDay));
    directory = mkdtempSync(join(tmpdir(), 'json-dataBase-'));
  });

  afterEach(() => {
    vi.useRealTimers();
    rmSync(directory, { recursive: true });
  });

  it('saves and loads results with and without wasConfusedWith', () => {
    const dataBase = new JSONDataBase(join(directory, 'results.json'));
    const saveData = [
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
      {
        id: 'b',
        timestamp: 2 * millisecondsPerDay,
        correctness: 0,
        wasConfusedWith: ['c', 'd'],
      },
    ];
    dataBase.saveData(saveData);
    expect(dataBase.loadSaveData()).toStrictEqual(saveData);
    dataBase.close();
  });

  it('creates a missing file and loads no results from it', () => {
    const path = join(directory, 'results.json');
    const dataBase = new JSONDataBase(path);
    expect(existsSync(path)).toBe(true);
    expect(dataBase.loadSaveData()).toStrictEqual([]);
  });

  it('reads an existing file and treats an empty file as having no results', () => {
    const path = join(directory, 'results.json');
    new JSONDataBase(path).saveData([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
    ]);
    expect(new JSONDataBase(path).loadSaveData()).toStrictEqual([
      { id: 'a', timestamp: 1 * millisecondsPerDay, correctness: 1 },
    ]);
    writeFileSync(path, '');
    expect(new JSONDataBase(path).loadSaveData()).toStrictEqual([]);
  });

  it('loads results ordered by timestamp, keeping the saved order for ties', () => {
    const dataBase = new JSONDataBase(join(directory, 'results.json'));
    dataBase.saveData([
      { id: 'a', timestamp: 2 * millisecondsPerDay, correctness: 1 },
      { id: 'b', timestamp: 1 * millisecondsPerDay, correctness: 1 },
      { id: 'c', timestamp: 2 * millisecondsPerDay, correctness: 1 },
    ]);
    expect(dataBase.loadSaveData().map(({ id }) => id)).toEqual([
      'b',
      'a',
      'c',
    ]);
  });
});
