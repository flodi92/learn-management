import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { SaveData, TimedResult } from '../../../model';
import { flatMap, flatten, groupBy } from 'lodash';
import { millisecondsPerDay } from '../../../utils.constants';

interface ResultOfRelativeTime extends Omit<TimedResult, 'timestamp'> {
  daysBefore: number;
}

type GroupedResults = Record<string, ResultOfRelativeTime[]>;

interface JSONSave {
  referenceTimestamp: number;
  groupedResults: GroupedResults;
}

export const readResults = (path: string): SaveData => {
  const content = readFileSync(path, 'utf-8');
  const jsonSave: JSONSave = content.trim() === '' ? [] : JSON.parse(content);
  const resultsWithRelativeTime = flatten(flatMap(jsonSave.groupedResults));

  return resultsWithRelativeTime.map(({ daysBefore, ...results }) => ({
    timestamp: Math.round(
      jsonSave.referenceTimestamp - daysBefore * millisecondsPerDay,
    ),
    ...results,
  }));
};

export const writeResults = (path: string, results: SaveData): void => {
  const temporaryPath = `${path}.tmp`;

  const referenceTimestamp = Date.now();
  const resultsWithRelativeTime = results.map(({ timestamp, ...result }) => ({
    daysBefore: Number(
      ((referenceTimestamp - timestamp) / millisecondsPerDay).toFixed(5),
    ),
    ...result,
  }));

  const groupedResults: GroupedResults = groupBy(
    resultsWithRelativeTime,
    (result) => result.id,
  );

  writeFileSync(
    temporaryPath,
    JSON.stringify({ groupedResults, referenceTimestamp }, null, 2),
  );
  renameSync(temporaryPath, path);
};
