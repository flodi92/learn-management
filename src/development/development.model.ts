export type DevelopmentResultCommand =
  | { type: 'insertResult' }
  | { type: 'toggleCorrectness' }
  | { type: 'deleteResult' }
  | { type: 'changeCorrectness'; correctness: number }
  | { type: 'changeTimestamp'; millisecondsBeforeNow: number };
