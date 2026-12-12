import { Development } from '../../../development/development';
import { SaveData } from '../../../model';
import { readResults, writeResults } from './json.file';

export class JSONDevelopment implements Development {
  constructor(public readonly path: string) {}

  shiftAllTimestampsBack(timespan: number) {
    const results = readResults(this.path);
    for (const result of results) {
      result.timestamp -= Math.round(timespan);
    }
    writeResults(this.path, results);
  }

  insertResult(
    taskDescriptionId: string,
    timestamp: number,
    correctness: number,
  ) {
    const results = readResults(this.path);
    results.push({ id: taskDescriptionId, correctness, timestamp });
    writeResults(this.path, results);
  }

  deleteResult(taskDescriptionId: string, timestamp: number) {
    const results = readResults(this.path);
    const index = this.findNewestResult(results, taskDescriptionId, timestamp);
    results.splice(index, 1);
    writeResults(this.path, results);
  }

  changeResultCorrectness(
    taskDescriptionId: string,
    timestamp: number,
    correctness: number,
  ) {
    const results = readResults(this.path);
    results[
      this.findNewestResult(results, taskDescriptionId, timestamp)
    ].correctness = correctness;
    writeResults(this.path, results);
  }

  changeResultTimestamp(
    taskDescriptionId: string,
    timestamp: number,
    newTimestamp: number,
  ) {
    const results = readResults(this.path);
    results[
      this.findNewestResult(results, taskDescriptionId, timestamp)
    ].timestamp = newTimestamp;
    writeResults(this.path, results);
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
}
