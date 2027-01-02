import { difference, intersection, uniq } from 'lodash';
import { SchedulingRule } from '../learnScheduler.model';

export const injectIntroductionsForNewSubjects: SchedulingRule = {
  id: 'injectIntroductionsForNewSubjects',
  injectionFunctionCreator: ({ scheduled, all }) => {
    const introductions = all.filter(
      (description) => description.isIntroduction,
    );
    const knownDescriptions = all.filter(
      (description) => description.learningState !== 'notLearned',
    );

    const knownOrScheduledSubjects = uniq(
      [...knownDescriptions, ...scheduled].flatMap(
        (description) => description.subjects ?? [],
      ),
    );

    return (description) => {
      const newSubjects = difference(
        description.subjects ?? [],
        knownOrScheduledSubjects,
      );

      return introductions.filter(
        (introduction) =>
          intersection(introduction.subjects, newSubjects).length > 0,
      );
    };
  },
};
