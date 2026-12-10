import { Result, SaveData, TaskDescription, TimedResult } from '../model';
import { assembleNextSession } from './assembleNextSession';
import { convertToMap } from './learnScheduler.utils';

export class LearnScheduler<TD extends TaskDescription = TaskDescription> {
  private _results: TimedResult[] = [];

  constructor(public readonly taskDescriptions: TD[]) {}

  public nextSession(count: number, timestamp: number = Date.now()): TD[] {
    return assembleNextSession({
      count,
      timestamp,
      taskDescriptions: this.taskDescriptions,
      results: this._results,
    });
  }

  public recordResult(result: Result, timestamp: number = Date.now()) {
    const { id, correctness } = result;
    if (!this.taskDescriptionIds.includes(id)) {
      return;
    }

    if (correctness < 0 || correctness > 1) {
      throw new Error(
        `correctness for taskDescription ${id} must be between 0 and 1 inclusive`,
      );
    }

    this._results.push({ ...result, timestamp });
  }

  public recordResults(
    results: Record<string, number>,
    timestamp: number = Date.now(),
  ) {
    for (const [id, correctness] of Object.entries(results)) {
      this.recordResult({ id, correctness }, timestamp);
    }
  }

  public getSaveData(): SaveData {
    return this._results;
  }

  public restoreFromSaveData(saveData: SaveData) {
    this._results = saveData;
  }

  private get taskDescriptionIds() {
    return this.taskDescriptions.map((taskDescription) => taskDescription.id);
  }

  public get results() {
    return this._results;
  }

  public get idTaskDescriptionMapping() {
    return convertToMap(this.taskDescriptions);
  }
}
