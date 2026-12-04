import {
  developmentParseCorrectness,
  developmentParseTimespan,
} from './development.utils';
import {
  millisecondsPerDay,
  millisecondsPerHour,
  millisecondsPerMinute,
} from '../utils.constants';

describe('developmentParseTimespan', () => {
  it('converts days, hours and minutes to milliseconds', () => {
    expect(developmentParseTimespan('3d')).toBe(3 * millisecondsPerDay);
    expect(developmentParseTimespan('5h')).toBe(5 * millisecondsPerHour);
    expect(developmentParseTimespan('6m')).toBe(6 * millisecondsPerMinute);
    expect(developmentParseTimespan(' 12H ')).toBe(12 * millisecondsPerHour);
  });

  it('rejects everything else', () => {
    ['', 'd', '3', '3x', '-3d', '1.5h', '3 d', '3dd'].forEach((text) =>
      expect(developmentParseTimespan(text)).toBeUndefined(),
    );
  });
});

describe('developmentParseCorrectness', () => {
  it('converts a percentage to a correctness', () => {
    expect(developmentParseCorrectness('30%')).toBe(0.3);
    expect(developmentParseCorrectness('0%')).toBe(0);
    expect(developmentParseCorrectness('100%')).toBe(1);
  });

  it('rejects a missing percent sign and percentages above 100', () => {
    ['', '%', '30', '101%', '-1%', '1.5%'].forEach((text) =>
      expect(developmentParseCorrectness(text)).toBeUndefined(),
    );
  });
});
