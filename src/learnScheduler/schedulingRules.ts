import { flatten, groupBy, intersection, uniq } from 'lodash';
import { LearningState, TaskDescription, TimedResult } from '../model';
import {
  SchedulingRule,
  TaskDescriptionWithStatistics,
} from './learnScheduler.model';
import { convertToMap } from './learnScheduler.utils';
import { getTaskDescriptionsWithChildren } from './learnScheduler.utils/getTaskDescriptionsWithChildren';
import { getIdAndChildrenIds } from './learnScheduler.utils/getIdAndChildrenIds';
import { isNotUndefined } from '../utils';

export const noInstructionForKnownSubjects: SchedulingRule = {
  id: 'noInstructionForKnownSubjects',
  hasLessPriorityThan: [],
  sortingFunctionCreator: ({ scheduled }) => {
    const knownSubjects = scheduled
      .filter((description) => description.learningState !== 'notLearned')
      .flatMap((description) => description.subjects ?? []);

    return (a, b) => {
      if (a.isIntroduction) {
        if (a.subjects?.every((subject) => knownSubjects.includes(subject))) {
          return 1;
        }
      } else if (b.isIntroduction) {
        if (b.subjects?.every((subject) => knownSubjects.includes(subject))) {
          return -1;
        }
      }

      return 0;
    };
  },
};

export const learnParentsAfterChildren: SchedulingRule = {
  id: 'learnParentsAfterChildren',
  hasLessPriorityThan: ['noInstructionForKnownSubjects'],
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

      return allForRepeat === 0 ? 1 : scheduledForRepeat / allForRepeat;
    },
  },
  keep0: {
    learnedScheduledOfScheduled: ({ scheduled }) =>
      scheduled.filter((d) => d.learningState === 'learned').length /
      scheduled.length,
  },
};

export const instructionFirst: SchedulingRule = {
  id: 'instructionFirst',
  hasLessPriorityThan: ['prioritizeLearningStates'],
  sortingFunctionCreator: () => (a, b) => {
    if (a.isIntroduction) {
      if (a.subjects?.every((subject) => b.subjects?.includes(subject))) {
        return -1;
      }
    } else if (b.isIntroduction) {
      if (b.subjects?.every((subject) => a.subjects?.includes(subject))) {
        return 1;
      }
    }

    return 0;
  },
};

export const prioritizeByRelevance: SchedulingRule = {
  id: 'prioritizeByRelevance',
  hasLessPriorityThan: ['instructionFirst'],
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

    return (a, b) =>
      intersection(b.categories ?? [], learningAndScheduledCategories).length -
      intersection(a.categories ?? [], learningAndScheduledCategories).length;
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
  selectResults: (
    results: TimedResult[],
    taskDescriptionsMap: Record<string, TaskDescription>,
  ) => {
    const taskDescriptionsWithChildrenMap =
      getTaskDescriptionsWithChildren(taskDescriptionsMap);

    const groupedResults = groupBy(results, (result) => result.id);

    const getRelevantResults = (taskDescription: TaskDescription) => {
      const relevantIds = getIdAndChildrenIds(
        taskDescription.id,
        taskDescriptionsWithChildrenMap,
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
  noInstructionForKnownSubjects,
  learnParentsAfterChildren,
  prioritizeLearningStates,
  instructionFirst,
  prioritizeByRelevance,
  learnLinkedDescriptionsTogether,
  learnCategoriesTogether,
  prioritizeByComplexity,
  computeMasteryWithResultsOfChildren,
];
