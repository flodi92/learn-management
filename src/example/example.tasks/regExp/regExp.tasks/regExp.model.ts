import { Task, TaskDescription } from '../../../../model';
import { regExpSubjectDefinitions } from './regExp.subjectDefinitions';

export interface InitialRegExpTaskDescription {
  expression: RegExp;
  positiveExamples: string[];
  negativeExamples: string[];
  parents: RegExp[];
  confusedWith?: RegExp[];
  equalTo?: RegExp[];
  subjects: RegExpSubject[];
  extraSubjects?: RegExpSubject[];
  categories: RegExpCategory[];
  relevance: RegExpRelevance;
  complexity: RegExpComplexity;
}

export const regExpSubstitutions = {
  type: 'substitution',
  mappings: [
    {
      a: 'a',
      b: 'b',
      x: 'x',
      y: 'y',
      z: 'z',
    },
    {
      a: 'x',
      b: 'y',
      x: 'a',
      y: 'b',
      z: 'c',
    },
    {
      a: 'd',
      b: 'e',
      x: 'j',
      y: 'k',
      z: 'l',
    },
  ],
} as const;

type RegExpSubstitutions = typeof regExpSubstitutions;

type RegExpVariants = RegExpSubstitutions; // | something else

export interface RegExpNormalTaskDescription extends Required<TaskDescription> {
  expression: InitialRegExpTaskDescription['expression'];
  positiveExamples: InitialRegExpTaskDescription['positiveExamples'];
  negativeExamples: InitialRegExpTaskDescription['negativeExamples'];
  variants: RegExpVariants[];
  isIntroduction: false;
}

export interface RegExpIntroductionTaskDescription extends TaskDescription {
  isIntroduction: true;
  expression: string;
  description: string;
  explanation: string;
}

export type RegExpTaskDescription =
  RegExpNormalTaskDescription | RegExpIntroductionTaskDescription;

interface RegExpSubstitution {
  type: 'substitution';
  mapping: Record<string, string>;
}

type RegExpVariant = RegExpSubstitution; // something else

export interface RegExpTask extends Task {
  expression: RegExp;
  positiveExamples: string[];
  negativeExamples: string[];
  variant: RegExpVariant;
}

export const regExpCategories = [
  'characterClass',
  'assertion',
  'groupsAndBackreferences',
  'quantifier',
  'modifier',
] as const;

export type RegExpCategory = (typeof regExpCategories)[number];

export const regExpRelevances = [1, 2, 3] as const;

export type RegExpRelevance = (typeof regExpRelevances)[number];

export const regExpComplexities = [1, 2, 3] as const;

export type RegExpComplexity = (typeof regExpComplexities)[number];

export interface RegExpSubjectDefinitionInterface {
  category: RegExpCategory;
  relevance: RegExpRelevance;
  description: string;
  // explanation: string; // @todo
}

export type RegExpSubjectDefinitions = typeof regExpSubjectDefinitions;

export type RegExpSubject = keyof RegExpSubjectDefinitions;

export type RegExpSubjectDefinition = RegExpSubjectDefinitions[RegExpSubject];
