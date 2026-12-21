import { difference } from 'lodash';
import { TaskDescription } from '../../model';

export const getIntroductionsOfSubjects = (
  subjects: string[],
  allTaskDescriptions: TaskDescription[],
) =>
  allTaskDescriptions.filter(
    (description) =>
      description.isIntroduction &&
      difference(description.subjects ?? [], subjects).length === 0,
  );
