import { TimedResult } from '../model';
import { correctnessThreshold } from '../utils.constants';
import { Development } from './development';
import { developmentInsertedResultCorrectness } from './development.constants';
import { DevelopmentResultCommand } from './development.model';

export class DevelopmentActions {
  constructor(
    private readonly development: Development,
    private readonly reloadData: () => void,
    private readonly getNow = () => Date.now(),
  ) {}

  shiftAllDatesBack(timespanMilliseconds: number) {
    this.development.shiftAllTimestampsBack(timespanMilliseconds);
    this.reloadData();
  }

  insertResultNow(taskDescriptionId: string) {
    const result = this.insertResult({
      id: taskDescriptionId,
      timestamp: this.getNow(),
      correctness: developmentInsertedResultCorrectness,
    });
    this.reloadData();
    return result;
  }

  executeResultCommand(result: TimedResult, command: DevelopmentResultCommand) {
    const changedResult = this.applyResultCommand(result, command);
    this.reloadData();
    return changedResult;
  }

  private applyResultCommand(
    result: TimedResult,
    command: DevelopmentResultCommand,
  ) {
    switch (command.type) {
      case 'insertResult':
        return this.insertResult({
          id: result.id,
          timestamp: result.timestamp,
          correctness: developmentInsertedResultCorrectness,
        });
      case 'deleteResult':
        this.development.deleteResult(result.id, result.timestamp);
        return undefined;
      case 'toggleCorrectness':
        return this.changeCorrectness(
          result,
          result.correctness > correctnessThreshold ? 0 : 1,
        );
      case 'changeCorrectness':
        return this.changeCorrectness(result, command.correctness);
      case 'changeTimestamp':
        return this.changeTimestamp(
          result,
          this.getNow() - command.millisecondsBeforeNow,
        );
    }
  }

  private insertResult(result: TimedResult) {
    this.development.insertResult(
      result.id,
      result.timestamp,
      result.correctness,
    );
    return result;
  }

  private changeCorrectness(result: TimedResult, correctness: number) {
    this.development.changeResultCorrectness(
      result.id,
      result.timestamp,
      correctness,
    );
    return { ...result, correctness };
  }

  private changeTimestamp(result: TimedResult, timestamp: number) {
    this.development.changeResultTimestamp(
      result.id,
      result.timestamp,
      timestamp,
    );
    return { ...result, timestamp };
  }
}
