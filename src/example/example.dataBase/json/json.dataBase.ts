import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { Development } from '../../../development/development';
import { SaveData, SaveDataBase } from '../../../model';
import { millisecondsPerDay } from '../../../utils.constants';
import { GroupedResults } from '../../../learnScheduler/learnScheduler.model';
import { flatMap, flatten, groupBy } from 'lodash';

export class JSONDataBase implements SaveDataBase, Development {
  constructor(public readonly path: string) {
    if (!existsSync(path)) {
      this.writeResults([]);
    }
  }

  loadSaveData(): SaveData {
    return this.readResults().sort((a, b) => a.timestamp - b.timestamp);
  }

  saveData(saveData: SaveData): void {
    this.writeResults(saveData);
  }

  shiftAllTimestampsBack(timespan: number) {
    const results = this.readResults();
    for (const result of results) {
      result.timestamp -= Math.round(timespan);
    }
    this.writeResults(results);
  }

  insertResult(
    taskDescriptionId: string,
    timestamp: number,
    correctness: number,
  ) {
    const results = this.readResults();
    results.push({ id: taskDescriptionId, correctness, timestamp });
    this.writeResults(results);
  }

  deleteResult(taskDescriptionId: string, timestamp: number) {
    const results = this.readResults();
    const index = this.findNewestResult(results, taskDescriptionId, timestamp);
    results.splice(index, 1);
    this.writeResults(results);
  }

  changeResultCorrectness(
    taskDescriptionId: string,
    timestamp: number,
    correctness: number,
  ) {
    const results = this.readResults();
    results[
      this.findNewestResult(results, taskDescriptionId, timestamp)
    ].correctness = correctness;
    this.writeResults(results);
  }

  changeResultTimestamp(
    taskDescriptionId: string,
    timestamp: number,
    newTimestamp: number,
  ) {
    const results = this.readResults();
    results[
      this.findNewestResult(results, taskDescriptionId, timestamp)
    ].timestamp = newTimestamp;
    this.writeResults(results);
  }

  close() {}

  private findNewestResult(
    results: SaveData,
    taskDescriptionId: string,
    timestamp: number,
  ): number {
    const index = results.findLastIndex(
      (result) =>
        result.id === taskDescriptionId &&
        Math.abs(result.timestamp - timestamp) < 100,
    );
    if (index === -1) {
      throw new Error(
        `No result found for task description "${taskDescriptionId}" at timestamp ${timestamp}`,
      );
    }
    return index;
  }

  private _referenceTimestamp?: number;

  private get referenceTimestamp() {
    if (this._referenceTimestamp === undefined) {
      this._referenceTimestamp = Date.now();
    }
    return this._referenceTimestamp;
  }

  private convertToDaysBefore(timestamp: number) {
    return Number(
      ((this.referenceTimestamp - timestamp) / millisecondsPerDay).toFixed(5),
    );
  }

  private convertToTimestamp(daysBefore: number) {
    return Math.round(
      this.referenceTimestamp - daysBefore * millisecondsPerDay,
    );
  }
  private writeResults(results: SaveData): void {
    const temporaryPath = `${this.path}.tmp`;

    const resultsWithRelativeTime = results.map(({ timestamp, ...result }) => ({
      daysBefore: this.convertToDaysBefore(timestamp),
      ...result,
    }));

    const groupedResults: GroupedResults = groupBy(
      resultsWithRelativeTime,
      (result) => result.id,
    );

    writeFileSync(temporaryPath, JSON.stringify(groupedResults, null, 2));
    renameSync(temporaryPath, this.path);
  }

  readResults(): SaveData {
    const content = readFileSync(this.path, 'utf-8');
    const groupedResults: GroupedResults =
      content.trim() === '' ? [] : JSON.parse(content);
    const resultsWithRelativeTime = flatten(flatMap(groupedResults));

    return resultsWithRelativeTime.map(({ daysBefore, ...results }) => ({
      timestamp: this.convertToTimestamp(daysBefore),
      ...results,
    }));
  }
}
