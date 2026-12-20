import { ConsoleDevelopmentInput } from './console.development.model';

export const developmentInputPrefix = 'd';
export const developmentShiftByKey = 'g';

export const developmentFixedInputs: Partial<
  Record<string, ConsoleDevelopmentInput>
> = {
  t: { type: 'shiftAllDatesBack' },
  n: { type: 'insertResult' },
  c: { type: 'toggleCorrectness' },
  x: { type: 'deleteResult' },
};

export const developmentShiftAllDatesBackQuestion =
  'Data manipulation! How much time do you want to set all timestamps back?';

export const developmentTimespanHelp =
  'Enter a whole number followed by d (days), h (hours) or m (minutes), e.g. 3d, 5h or 6m. Leave it empty to cancel.';

export const developmentInvalidTimespanMessage = 'Invalid timespan.';

export const developmentHelpLines = [
  'development: dt sets all timestamps back (asks for the timespan), dg3d, dg2h or dg5m sets them back right away (dg-3d, dg-2h or dg-5m does the reverse)',
  'development on a focused examination: dn inserts a correct one with the same time (on a focused taskDescription: now), dc toggles the correctness, dx deletes the result, d30% sets the correctness, d3d, d2h or d4m sets the time to that long before now',
];

export const developmentInputLabel = 'development input: ';
