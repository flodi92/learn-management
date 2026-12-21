import { uniq } from 'lodash';
import {
  InitialRegExpTaskDescription,
  RegExpCategory,
  RegExpIntroductionTaskDescription,
  RegExpNormalTaskDescription,
  RegExpRelevance,
  RegExpScale,
  RegExpSubject,
  RegExpSubjectDefinitions,
  regExpSubstitutions,
} from '../regExp.model';
import { regExpSubjectDefinitions } from '../regExp.subjectDefinitions';
import { getComplexityOfExpression } from './regExp.complexity';
import {
  getParentExpressionIds,
  RegExpTaskDescriptionWithSubjects,
} from './regExp.parents';
import { getSubjectsFromExpression } from './regExp.subjects';
import { getIdFromInitialTaskDescription } from './regExp.getIdFromInitialTaskDescription';

const getCategoriesFromSubjects = (
  subjects: RegExpSubject[],
): RegExpCategory[] =>
  uniq(subjects.map((subject) => regExpSubjectDefinitions[subject].category));

const getRelevanceFromSubjects = (subjects: RegExpSubject[]): RegExpRelevance =>
  subjects.reduce<RegExpRelevance>(
    (maxRelevance, subject) =>
      (regExpSubjectDefinitions[subject].relevance > maxRelevance
        ? regExpSubjectDefinitions[subject].relevance
        : maxRelevance) as RegExpRelevance,
    1,
  );

export const normalizeTaskDescriptions = (
  initialTaskDescriptions: InitialRegExpTaskDescription[],
): RegExpNormalTaskDescription[] => {
  const taskDescriptionsWithDerivedSubjects = initialTaskDescriptions.map(
    (task): RegExpTaskDescriptionWithSubjects => ({
      expression: task.expression,
      subjects: getSubjectsFromExpression(task.expression),
    }),
  );

  return taskDescriptionsWithDerivedSubjects.flatMap(
    (taskDescriptionsWithSubjects, index) => {
      const initialTaskDescription = initialTaskDescriptions[index];
      const subjects = uniq([
        ...taskDescriptionsWithSubjects.subjects,
        ...(initialTaskDescription.extraSubjects ?? []),
      ]);

      return [RegExpScale.Selection, RegExpScale.Writing].map((scale) => ({
        id: getIdFromInitialTaskDescription(
          taskDescriptionsWithSubjects,
          scale,
        ),
        expression: initialTaskDescription.expression,
        positiveExamples: initialTaskDescription.positiveExamples,
        negativeExamples: initialTaskDescription.negativeExamples,
        parents: getParentExpressionIds(
          taskDescriptionsWithSubjects,
          taskDescriptionsWithDerivedSubjects,
          scale,
        ),
        confusedWith: initialTaskDescription.confusedWith?.map(String) ?? [],
        equalTo: initialTaskDescription.equalTo?.map(String) ?? [],
        subjects,
        categories: getCategoriesFromSubjects(subjects),
        relevance: getRelevanceFromSubjects(subjects),
        complexity: getComplexityOfExpression(
          initialTaskDescription.expression,
        ),
        scale,
        variants: [regExpSubstitutions],
        isIntroduction: false,
      }));
    },
  );
};

export const normalizeIntroductionTaskDescriptions = (
  regExpSubjectDefinitions: RegExpSubjectDefinitions,
) =>
  Object.entries(regExpSubjectDefinitions).map(
    ([
      subject,
      { category, description, explanation, relevance },
    ]): RegExpIntroductionTaskDescription => ({
      isIntroduction: true,
      id: `introduction_${subject}`,
      expression: subject,
      description,
      explanation,
      subjects: [subject],
      categories: [category],
      relevance,
      complexity: 1,
      confusedWith: [],
      equalTo: [],
      parents: [],
    }),
  );
