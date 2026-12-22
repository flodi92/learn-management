import { Interface } from 'node:readline/promises';
import { DevelopmentActions } from '../../../development/development.actions';
import { developmentParseTimespan } from '../../../development/development.utils';
import { helpColor } from '../console.constants';
import {
  developmentInvalidTimespanMessage,
  developmentShiftAllDatesBackQuestion,
  developmentTimespanHelp,
} from './console.development.constants';

export const developmentShiftAllDatesBackView = async (
  readline: Pick<Interface, 'question'>,
  actions: DevelopmentActions,
) => {
  clear();
  console.log(developmentShiftAllDatesBackQuestion);
  console.log(helpColor(developmentTimespanHelp));

  while (true) {
    const answer = (await readline.question('> ')).trim();
    if (answer === '') return;

    const timespanMilliseconds = developmentParseTimespan(answer);
    if (timespanMilliseconds !== undefined) {
      actions.shiftAllDatesBack(timespanMilliseconds);
      return;
    }
    console.log(developmentInvalidTimespanMessage);
  }
};

const clear = () => process.stdout.write('\x1Bc');
