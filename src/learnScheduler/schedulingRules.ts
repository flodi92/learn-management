import { difference, flatten, groupBy, intersection, uniq } from 'lodash';
import { LearningState, TaskDescription } from '../model';
import { isNotUndefined } from '../utils';
import { SchedulingRule } from './learnScheduler.model';
import { TaskDescriptionWithStatistics } from '../model';
import { convertToMap } from './learnScheduler.utils';
import { getIdAndChildrenIds } from './learnScheduler.utils/getIdAndChildrenIds';

export const noIntroductionByRegularScheduling: SchedulingRule = {
  id: 'noIntroductionByRegularScheduling',
  sortingFunctionCreator: () => (a, b) =>
    a.isIntroduction ? 1 : b.isIntroduction ? -1 : 0,
};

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

      return introductions.find(
        (introduction) =>
          intersection(introduction.subjects, newSubjects).length > 0,
      );
    };
  },
};

export const learnParentsAfterChildren: SchedulingRule = {
  id: 'learnParentsAfterChildren',
  hasLessPriorityThan: ['noIntroductionByRegularScheduling'],
  sortingFunctionCreator: ({ scheduled, all }) => {
    const scheduledMap = convertToMap(scheduled);
    const notLearnedMap = convertToMap(
      all.filter((description) => description.learningState === 'notLearned'),
    );
    const hasUnscheduledNotLearnedParent = (
      description: TaskDescriptionWithStatistics,
    ) =>
      description.parents?.some(
        (parent) => notLearnedMap[parent] && !scheduledMap[parent],
      );
    return (a, b) =>
      hasUnscheduledNotLearnedParent(a)
        ? 1
        : hasUnscheduledNotLearnedParent(b)
          ? -1
          : a.parents?.includes(b.id)
            ? 1
            : b.parents?.includes(a.id)
              ? -1
              : 0;
  },
};

export const prioritizeLearningStates: SchedulingRule = {
  id: 'prioritizeLearningStates',
  hasLessPriorityThan: ['learnParentsAfterChildren'],
  sortingFunctionCreator: () => {
    const learningStateValues: Record<LearningState, number> = {
      learningForRepeat: 3,
      forRepeat: 3,
      learning: 2,
      notLearned: 1,
      learned: 0,
    };
    return (a, b): number =>
      learningStateValues[b.learningState] -
      learningStateValues[a.learningState];
  },
  maximizeTowards1: {
    scheduledOfLearning: ({ scheduled, all }) =>
      scheduled.length /
      all.filter(
        (d) =>
          d.learningState === 'learning' ||
          d.learningState === 'learningForRepeat',
      ).length,

    learningOfScheduled: ({ scheduled, all }) =>
      all.filter(
        (d) =>
          d.learningState === 'learning' ||
          d.learningState === 'learningForRepeat',
      ).length / scheduled.length,

    scheduledForRepeatOfAllForRepeat: ({ scheduled, all }) => {
      const scheduledForRepeat = scheduled.filter(
        (d) => d.learningState === 'forRepeat',
      ).length;
      const allForRepeat = all.filter(
        (d) => d.learningState === 'forRepeat',
      ).length;

      return scheduledForRepeat / allForRepeat;
    },
  },
  keep0: {
    learnedScheduledOfScheduled: ({ scheduled }) =>
      scheduled.filter((d) => d.learningState === 'learned').length /
      scheduled.length,
  },
};

export const prioritizeByRelevance: SchedulingRule = {
  id: 'prioritizeByRelevance',
  hasLessPriorityThan: ['prioritizeLearningStates'],
  sortingFunctionCreator: () => (a, b) =>
    (a.relevance ?? 0) - (b.relevance ?? 0),
};

export const learnLinkedDescriptionsTogether: SchedulingRule = {
  id: 'learnLinkedDescriptionsTogether',
  hasLessPriorityThan: ['prioritizeByRelevance'],
  sortingFunctionCreator: ({ scheduled, all }) => {
    const relevantForLinkingMap = {
      ...convertToMap(scheduled),
      ...convertToMap(
        all.filter(
          (description) =>
            description.learningState === 'learning' ||
            description.learningState === 'learningForRepeat',
        ),
      ),
    };
    const countLinks = (description: TaskDescriptionWithStatistics) =>
      flatten([
        description.confusedWith ?? [],
        description.equalTo ?? [],
      ]).filter((value) => relevantForLinkingMap[value]).length;
    return (a, b): number => countLinks(b) - countLinks(a);
  },
};

export const learnCategoriesTogether: SchedulingRule = {
  id: 'learnCategoriesTogether',
  hasLessPriorityThan: ['learnLinkedDescriptionsTogether'],
  sortingFunctionCreator: ({ scheduled, all }) => {
    const learning = all.filter(
      (description) =>
        description.learningState === 'learning' ||
        description.learningState === 'learningForRepeat',
    );
    const learningAndScheduledCategories = uniq(
      [...scheduled, ...learning].flatMap(
        (description) => description.categories ?? [],
      ),
    );

    const compareCategories = (description: TaskDescriptionWithStatistics) =>
      intersection(description.categories ?? [], learningAndScheduledCategories)
        .length -
      difference(description.categories ?? [], learningAndScheduledCategories)
        .length;

    return (a, b) => compareCategories(b) - compareCategories(a);
  },
};

export const prioritizeByComplexity: SchedulingRule = {
  id: 'prioritizeByComplexity',
  hasLessPriorityThan: ['learnCategoriesTogether'],
  sortingFunctionCreator: () => (a, b) =>
    (a.complexity ?? 0) - (b.complexity ?? 0),
};

export const computeMasteryWithResultsOfChildren: SchedulingRule = {
  id: 'computeMasteryWithResultsOfChildren',
  selectResults: (results, taskDescriptionsMap) => {
    const groupedResults = groupBy(results, (result) => result.id);

    const getRelevantResults = (taskDescription: TaskDescription) => {
      const relevantIds = getIdAndChildrenIds(
        taskDescription.id,
        taskDescriptionsMap,
      );

      return flatten(
        relevantIds.map((id) => groupedResults[id]).filter(isNotUndefined),
      );
    };

    return Object.fromEntries(
      Object.keys(groupedResults).map((id) => [
        id,
        getRelevantResults(taskDescriptionsMap[id]),
      ]),
    );
  },
};

export const schedulingRules: SchedulingRule[] = [
  noIntroductionByRegularScheduling,
  injectIntroductionsForNewSubjects,
  learnParentsAfterChildren,
  prioritizeLearningStates,
  prioritizeByRelevance,
  learnLinkedDescriptionsTogether,
  learnCategoriesTogether,
  prioritizeByComplexity,
  computeMasteryWithResultsOfChildren,
];
