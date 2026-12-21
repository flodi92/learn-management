import { RegExpScale } from '../regExp.model';
import { RegExpTaskDescriptionWithSubjects } from './regExp.parents';

export const getIdFromInitialTaskDescription = (
  description: RegExpTaskDescriptionWithSubjects,
  scale: RegExpScale,
) =>
  scale === RegExpScale.Selection
    ? String(description.expression)
    : `${String(description.expression)}_writing`;
