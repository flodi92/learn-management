export interface Development {
  shiftAllTimestampsBack(timespan: number): void; // time span in milliseconds
  insertResult(
    taskDescriptionId: string,
    timestamp: number,
    correctness: number,
  ): void;
  deleteResult(taskDescriptionId: string, timestamp: number): void;
  changeResultCorrectness(
    taskDescriptionId: string,
    timestamp: number,
    correctness: number,
  ): void;
  changeResultTimestamp(
    taskDescriptionId: string,
    timestamp: number,
    newTimestamp: number,
  ): void;
}
