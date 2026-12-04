import { Interface } from 'node:readline/promises';
import { DevelopmentActions } from '../../../development/development.actions';
import { developmentParseInput } from './console.development.utils';
import { developmentShiftAllDatesBackView } from './console.developmentShiftAllDatesBackView';

export const developmentHandleAnswer = async (
  answer: string,
  readline: Pick<Interface, 'question'>,
  actions?: DevelopmentActions,
) => {
  const input = developmentParseInput(answer.trim());
  if (!actions || typeof input === 'string') return false;

  if (input.type === 'shiftAllDatesBack') {
    await developmentShiftAllDatesBackView(readline, actions);
    return true;
  }
  if (input.type === 'shiftAllDatesBackBy') {
    actions.shiftAllDatesBack(input.timespanMilliseconds);
    return true;
  }
  return false;
};
