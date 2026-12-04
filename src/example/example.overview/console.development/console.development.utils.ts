import {
  developmentParseCorrectness,
  developmentParseTimespan,
} from '../../../development/development.utils';
import {
  developmentFixedInputs,
  developmentInputPrefix,
  developmentShiftByKey,
} from './console.development.constants';
import { ConsoleDevelopmentParsedInput } from './console.development.model';

export const developmentParseInput = (
  input: string,
): ConsoleDevelopmentParsedInput => {
  if (!input.startsWith(developmentInputPrefix)) return 'invalid';

  const argument = input.slice(developmentInputPrefix.length);
  const fixedInput = developmentFixedInputs[argument];
  if (fixedInput) return fixedInput;
  if (/^\d*$/.test(argument)) return 'incomplete';

  if (argument.startsWith(developmentShiftByKey)) {
    const timespan = argument.slice(developmentShiftByKey.length);
    if (/^\d*$/.test(timespan)) return 'incomplete';

    const timespanMilliseconds = developmentParseTimespan(timespan);
    return timespanMilliseconds === undefined
      ? 'invalid'
      : { type: 'shiftAllDatesBackBy', timespanMilliseconds };
  }

  const correctness = developmentParseCorrectness(argument);
  if (correctness !== undefined)
    return { type: 'changeCorrectness', correctness };

  const millisecondsBeforeNow = developmentParseTimespan(argument);
  if (millisecondsBeforeNow !== undefined) {
    return { type: 'changeTimestamp', millisecondsBeforeNow };
  }
  return 'invalid';
};
