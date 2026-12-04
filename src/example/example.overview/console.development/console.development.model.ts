import { DevelopmentResultCommand } from '../../../development/development.model';

export type ConsoleDevelopmentInput =
  | { type: 'shiftAllDatesBack' }
  | { type: 'shiftAllDatesBackBy'; timespanMilliseconds: number }
  | DevelopmentResultCommand;

export type ConsoleDevelopmentParsedInput =
  ConsoleDevelopmentInput | 'incomplete' | 'invalid';
