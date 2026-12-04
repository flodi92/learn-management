export interface Development {
  shiftAllDatesBack(numberOfDays: number): void;
  insertResult(
    taskDescriptionId: string,
    timestamp: number,
    correctness: number,
  ): void;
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
