import Database from 'better-sqlite3';
import { Development } from '../../../development/development';

export class SQLiteDevelopment implements Development {
  private db: Database.Database;

  constructor(path: string) {
    this.db = new Database(path);
  }

  shiftAllTimestampsBack(timespan: number) {
    this.db
      .prepare('UPDATE results SET timestamp = timestamp - ?')
      .run(Math.round(timespan));
  }

  insertResult(
    taskDescriptionId: string,
    timestamp: number,
    correctness: number,
  ) {
    this.db
      .prepare(
        'INSERT INTO results (id, correctness, timestamp) VALUES (?, ?, ?)',
      )
      .run(taskDescriptionId, correctness, timestamp);
  }

  deleteResult(taskDescriptionId: string, timestamp: number) {
    const { changes } = this.db
      .prepare(
        'DELETE FROM results WHERE rowid = (SELECT max(rowid) FROM results WHERE id = ? AND timestamp = ?)',
      )
      .run(taskDescriptionId, timestamp);
    this.assertResultWasFound(changes, taskDescriptionId, timestamp);
  }

  changeResultCorrectness(
    taskDescriptionId: string,
    timestamp: number,
    correctness: number,
  ) {
    const { changes } = this.db
      .prepare(
        'UPDATE results SET correctness = ? WHERE rowid = (SELECT max(rowid) FROM results WHERE id = ? AND timestamp = ?)',
      )
      .run(correctness, taskDescriptionId, timestamp);
    this.assertResultWasFound(changes, taskDescriptionId, timestamp);
  }

  changeResultTimestamp(
    taskDescriptionId: string,
    timestamp: number,
    newTimestamp: number,
  ) {
    const { changes } = this.db
      .prepare(
        'UPDATE results SET timestamp = ? WHERE rowid = (SELECT max(rowid) FROM results WHERE id = ? AND timestamp = ?)',
      )
      .run(newTimestamp, taskDescriptionId, timestamp);
    this.assertResultWasFound(changes, taskDescriptionId, timestamp);
  }

  close() {
    this.db.close();
  }

  private assertResultWasFound(
    numberOfChanges: number | bigint,
    taskDescriptionId: string,
    timestamp: number,
  ) {
    if (numberOfChanges === 0) {
      throw new Error(
        `No result found for task description "${taskDescriptionId}" at timestamp ${timestamp}`,
      );
    }
  }
}
