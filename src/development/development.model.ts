export type DevelopmentResultCommand =
  | { type: 'insertResult' }
  | { type: 'toggleCorrectness' }
  | { type: 'changeCorrectness'; correctness: number }
  | { type: 'changeTimestamp'; millisecondsBeforeNow: number };
