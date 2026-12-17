import {
  millisecondsPerDay,
  millisecondsPerHour,
  millisecondsPerMinute,
} from './utils.constants';

export const isNotUndefined = <T>(value: T): value is Exclude<T, undefined> =>
  value !== undefined;

export const convertTimestampToDay = (timestamp: number) =>
  timestamp / millisecondsPerDay;

export const convertDayToTimestamp = (day: number) => day * millisecondsPerDay;

export const convertMillisecondsToHumanReadable = (milliseconds: number) => {
  let value = Math.floor(milliseconds / millisecondsPerDay);
  if (value > 0) return value === 1 ? `${value} day` : `${value} days`;

  value = Math.floor(milliseconds / millisecondsPerHour);
  if (value > 0) return value === 1 ? `${value} hour` : `${value} hours`;

  value = Math.floor(milliseconds / millisecondsPerMinute);
  if (value > 0) return value === 1 ? `${value} minute` : `${value} minutes`;

  return 'less than a minute';
};

export const convertMillisecondsToShortHumanReadable = (
  milliseconds: number,
) => {
  let value = Math.floor(milliseconds / millisecondsPerDay);
  if (value > 0) return `${value}d`;

  value = Math.floor(milliseconds / millisecondsPerHour);
  if (value > 0) return `${value}h`;

  value = Math.floor(milliseconds / millisecondsPerMinute);
  if (value > 0) return `${value}m`;

  return '<1m';
};

export const convertToMap = <T extends { id: string | number }>(arr: T[]) =>
  Object.fromEntries(
    arr.map((element) => [element.id, element] as [T['id'], T]),
  );

export type AssertTrue<T extends true> = T;

export type ExtendsType<T, U> = T extends U ? true : false;
