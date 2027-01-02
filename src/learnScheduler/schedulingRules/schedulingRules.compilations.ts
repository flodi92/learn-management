import { isNotUndefined } from '../../utils';
import { EvaluationFunction, SchedulingRule } from '../learnScheduler.model';
import { computeMasteryWithResultsOfChildren } from './computeMasteryWithResultsOfChildren';
import { injectIntroductionsForNewSubjects } from './injectIntroductionsForNewSubjects';
import { learnCategoriesTogether } from './learnCategoriesTogether';
import { learnLinkedDescriptionsTogether } from './learnLinkedDescriptionsTogether';
import { learnChildrenAfterParents } from './learnChildrenAfterParents';
import { noIntroductionByRegularScheduling } from './noIntroductionByRegularScheduling';
import { prioritizeByComplexity } from './prioritizeByComplexity';
import { prioritizeByRelevance } from './prioritizeByRelevance';
import { prioritizeLearningStates } from './prioritizeLearningStates';
import { sameTaskDescriptionOfHigherScaleOnDifferentSession } from './sameTaskDescriptionOfHigherScaleOnDifferentSession';

export const schedulingRules: SchedulingRule[] = [
  noIntroductionByRegularScheduling,
  injectIntroductionsForNewSubjects,
  // sameTaskDescriptionOfHigherScaleOnDifferentSession,
  // learnChildrenAfterParents,
  prioritizeLearningStates,
  // prioritizeByRelevance,
  // learnLinkedDescriptionsTogether,
  // learnCategoriesTogether,
  // prioritizeByComplexity,
  computeMasteryWithResultsOfChildren,
];

export const sortingFunctionCreators = schedulingRules
  .map((rule) => rule.sortingFunctionCreator)
  .filter(isNotUndefined);

export const filterFunctionCreators = schedulingRules
  .map((rule) => rule.filterFunctionCreator)
  .filter(isNotUndefined);

export const getResultsOfTaskDescriptions = schedulingRules
  .map((rule) => rule.selectResults)
  .find(isNotUndefined)!;

export const injectionFunctionCreators = schedulingRules
  .map((rule) => rule.injectionFunctionCreator)
  .filter(isNotUndefined);

export const maximizeTowards1 = schedulingRules
  .map((rule) => rule.maximizeTowards1)
  .filter(isNotUndefined)
  .reduce(
    (acc, curr) => ({ ...acc, ...curr }),
    {} as Record<string, EvaluationFunction>,
  );

export const keep0 = schedulingRules
  .map((rule) => rule.keep0)
  .filter(isNotUndefined)
  .reduce(
    (acc, curr) => ({ ...acc, ...curr }),
    {} as Record<string, EvaluationFunction>,
  );
