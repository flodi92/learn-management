import { developmentParseInput } from './console.development.utils';
import {
  millisecondsPerDay,
  millisecondsPerHour,
  millisecondsPerMinute,
} from '../../../utils.constants';

describe('developmentParseInput', () => {
  it.each([
    ['dt', { type: 'shiftAllDatesBack' }],
    ['dn', { type: 'insertResult' }],
    ['dc', { type: 'toggleCorrectness' }],
    ['dx', { type: 'deleteResult' }],
    [
      'dg3d',
      {
        type: 'shiftAllDatesBackBy',
        timespanMilliseconds: 3 * millisecondsPerDay,
      },
    ],
    [
      'dg2h',
      {
        type: 'shiftAllDatesBackBy',
        timespanMilliseconds: 2 * millisecondsPerHour,
      },
    ],
    [
      'dg5m',
      {
        type: 'shiftAllDatesBackBy',
        timespanMilliseconds: 5 * millisecondsPerMinute,
      },
    ],
    [
      'dg-3d',
      {
        type: 'shiftAllDatesBackBy',
        timespanMilliseconds: -3 * millisecondsPerDay,
      },
    ],
    ['d30%', { type: 'changeCorrectness', correctness: 0.3 }],
    [
      'd3d',
      {
        type: 'changeTimestamp',
        millisecondsBeforeNow: 3 * millisecondsPerDay,
      },
    ],
    [
      'd2h',
      {
        type: 'changeTimestamp',
        millisecondsBeforeNow: 2 * millisecondsPerHour,
      },
    ],
    [
      'd4m',
      {
        type: 'changeTimestamp',
        millisecondsBeforeNow: 4 * millisecondsPerMinute,
      },
    ],
  ])('parses %s', (input, expected) => {
    expect(developmentParseInput(input)).toEqual(expected);
  });

  it('waits for more input after the prefix and after digits', () => {
    ['d', 'd3', 'd30', 'dg', 'dg3', 'dg-', 'dg-3'].forEach((input) =>
      expect(developmentParseInput(input)).toBe('incomplete'),
    );
  });

  it('rejects input that can never become a command', () => {
    [
      'x',
      'dy',
      'c3x',
      'd101%',
      'dt3',
      'd3dd',
      'd%',
      'dg3x',
      'dgd',
      'dg3dd',
    ].forEach((input) => expect(developmentParseInput(input)).toBe('invalid'));
  });
});
