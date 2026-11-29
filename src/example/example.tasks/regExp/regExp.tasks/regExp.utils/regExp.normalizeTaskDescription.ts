import {
  InitialRegExpTaskDescription,
  RegExpIntroductionTaskDescription,
  RegExpSubjectDefinitions,
  regExpSubstitutions,
  RegExpNormalTaskDescription,
} from '../regExp.model';

export const normalizeTaskDescriptions = (
  initialTaskDescription: InitialRegExpTaskDescription[],
): RegExpNormalTaskDescription[] =>
  initialTaskDescription.map((value) => ({
    expression: value.expression,
    positiveExamples: value.positiveExamples,
    negativeExamples: value.negativeExamples,
    id: String(value.expression),
    parents: value.parents.map(String),
    confusedWith: value.confusedWith?.map(String) ?? [],
    equalTo: value.equalTo?.map(String) ?? [],
    subjects: [...value.subjects, ...(value.extraSubjects ?? [])],
    categories: value.categories,
    relevance: value.relevance,
    complexity: value.complexity,
    variants: [regExpSubstitutions],
    isIntroduction: false,
  }));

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
