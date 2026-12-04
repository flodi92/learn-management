import {
  millisecondsPerDay,
  millisecondsPerHour,
  millisecondsPerMinute,
} from '../utils.constants';

export const developmentTimespanUnitMilliseconds: Partial<
  Record<string, number>
> = {
  d: millisecondsPerDay,
  h: millisecondsPerHour,
  m: millisecondsPerMinute,
};

export const developmentInsertedResultCorrectness = 1;
