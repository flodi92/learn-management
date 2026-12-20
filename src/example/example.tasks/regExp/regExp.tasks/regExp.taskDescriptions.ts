import {
  InitialRegExpTaskDescription,
  RegExpTaskDescription,
} from './regExp.model';
import { regExpSubjectDefinitions } from './regExp.subjectDefinitions';
import {
  normalizeIntroductionTaskDescriptions,
  normalizeTaskDescriptions,
} from './regExp.utils/regExp.normalizeTaskDescription';

export const initialTaskDescriptions: InitialRegExpTaskDescription[] = [
  {
    expression: /xyz/,
    positiveExamples: ['xyz', 'xyzab', 'abxyz'],
    negativeExamples: ['x', 'xy', 'XYZ'],
    confusedWith: [/^xyz$/],
    extraSubjects: ['x'],
  },
  {
    expression: /^xyz$/,
    positiveExamples: ['xyz'],
    negativeExamples: ['x', 'xy', 'xyzab', 'abxyz', 'XYZ'],
    confusedWith: [/xyz/, /^x|y|z$/],
    extraSubjects: ['x', '^', '$'],
  },
  {
    expression: /^xyz/,
    positiveExamples: ['xyz', 'xyzab'],
    negativeExamples: ['abxyz', 'xy'],
    confusedWith: [/xyz$/, /^[^xyz]$/],
  },
  {
    expression: /xyz$/,
    positiveExamples: ['xyz', 'abxyz'],
    negativeExamples: ['xyzab', 'xy'],
    confusedWith: [/^xyz/],
  },
  {
    expression: /^[xyz]$/,
    positiveExamples: ['x', 'z'],
    negativeExamples: ['a', 'b', 'xy', ''],
    confusedWith: [/^[^xyz]$/],
  },
  {
    expression: /^[^xyz]$/,
    positiveExamples: ['a', 'b'],
    negativeExamples: ['x', 'z', 'ab', 'xyz', ''],
    confusedWith: [/^[xyz]$/, /^xyz/],
  },
  {
    expression: /^x|y$/,
    positiveExamples: ['x', 'y', 'xy'],
    negativeExamples: ['z', 'yx'],
    confusedWith: [/^(x|y)$/],
  },
  {
    expression: /^(x|y)$/,
    positiveExamples: ['x', 'y'],
    negativeExamples: ['xy', 'z'],
    confusedWith: [/^x|y$/],
  },
  {
    expression: /^x*$/,
    positiveExamples: ['', 'x', 'xx', 'xxxxxx'],
    negativeExamples: ['y', 'x*', 'x+', 'x?'],
    confusedWith: [/^x+$/],
  },
  {
    expression: /^x+$/,
    positiveExamples: ['x', 'xx', 'xxxxxx'],
    negativeExamples: ['', 'y', 'x+', 'x*', 'x?'],
    confusedWith: [/^x*$/],
  },
  {
    expression: /^x?$/,
    positiveExamples: ['x', ''],
    negativeExamples: ['xx', 'xxxxxx', 'y', 'x?', 'x+', 'x*'],
  },
  {
    expression: /^.$/,
    positiveExamples: ['x', '1', '\t', ' ', '$'],
    negativeExamples: ['\n', '\r'],
    confusedWith: [/^\w$/],
  },
  {
    expression: /^\s$/,
    positiveExamples: ['\t', ' '],
    negativeExamples: ['x', '1', '$'],
    confusedWith: [/^\S$/],
  },
  {
    expression: /^\S$/,
    positiveExamples: ['x', '1', '$'],
    negativeExamples: ['\t', ' '],
    confusedWith: [/^\s$/],
  },
  {
    expression: /^\w$/,
    positiveExamples: ['1', '7', 'a', 'x', '_'],
    negativeExamples: ['$', '\t', ' '],
    confusedWith: [/^\W$/, /^\d$/, /^.$/],
  },
  {
    expression: /^\W$/,
    positiveExamples: ['$', '\t', ' '],
    negativeExamples: ['1', '7', 'a', 'x', '_'],
    confusedWith: [/^\w$/],
  },
  {
    expression: /^\d$/,
    positiveExamples: ['1', '7'],
    negativeExamples: ['x', '$', '\t', ' '],
    confusedWith: [/^\D$/, /^\w$/],
    equalTo: [/^[0-9]$/],
  },
  {
    expression: /^\D$/,
    positiveExamples: ['x', '$', '\t', ' '],
    negativeExamples: ['1', '7'],
    confusedWith: [/^\d$/],
  },

  {
    expression: /^[0-9]$/,
    positiveExamples: ['1', '7'],
    negativeExamples: ['x', '$', '\t', ' '],
    equalTo: [/^\d$/],
  },
  {
    expression: /^[xyz][^xyz]$/,
    positiveExamples: ['xa', 'yb'],
    negativeExamples: ['ax', 'xy', 'ab', 'by', 'yz', 'bc', 'x', '', 'xab'],
  },
  {
    expression: /^[xyz]+$/,
    positiveExamples: ['x', 'xy', 'yx'],
    negativeExamples: ['a', 'xa'],
    confusedWith: [/^(xyz)+$/],
  },
  {
    expression: /^[xyz]+a$/,
    positiveExamples: ['xa', 'xya', 'yxa'],
    negativeExamples: ['a', 'ab', 'x', 'xy'],
    confusedWith: [/^([xyz]a)+$/],
  },
  {
    expression: /^([xyz]a)+$/,
    positiveExamples: ['xa', 'xaya'],
    negativeExamples: ['x', 'a', 'xya', 'ax', 'axay', ''],
    confusedWith: [/^[xyz]+a$/],
  },
  {
    expression: /^(xyz)+$/,
    positiveExamples: ['xyz', 'xyzxyz'],
    negativeExamples: ['x', 'xy', 'xyzx'],
    confusedWith: [/^[xyz]+$/],
  },
  {
    expression: /^xy|z$/,
    positiveExamples: ['xy', 'z', 'xyz', 'xz'],
    negativeExamples: ['x', 'zx', 'yx', ''],
    confusedWith: [/^(xy|z)$/, /^((xy)|z)$/],
  },
  {
    expression: /^((xy)|z)$/,
    positiveExamples: ['xy', 'z'],
    negativeExamples: ['x', 'xyz', 'xz', 'zx', 'yx', ''],
    confusedWith: [/^xy|z$/],
    equalTo: [/^(xy|z)$/],
  },
  {
    expression: /^(xy|z)$/,
    positiveExamples: ['xy', 'z'],
    negativeExamples: ['x', 'xyz', 'xz', 'yx', 'zx', ''],
    confusedWith: [/^xy|z$/],
    equalTo: [/^((xy)|z)$/],
  },
  {
    expression: /^x|y|z$/,
    positiveExamples: ['x', 'y', 'z', 'xyz', 'zyx'],
    negativeExamples: [''],
    confusedWith: [/^xyz$/],
  },
  {
    expression: /^((xy)|z)+$/,
    positiveExamples: ['xy', 'z', 'xyz', 'xyxy', 'zxy', 'xyzxy'],
    negativeExamples: ['xz', 'xzy', 'yxz'],
    confusedWith: [/^((xy)+|z+)$/],
  },
  {
    expression: /^((xy)+|z+)$/,
    positiveExamples: ['xy', 'z', 'xyxy', 'zz'],
    negativeExamples: ['xyz', 'xyzxy', 'xyzz', ''],
    confusedWith: [/^((xy)|z)+$/],
  },
];

export const taskDescriptions: RegExpTaskDescription[] = [
  ...normalizeTaskDescriptions(initialTaskDescriptions),
  ...normalizeIntroductionTaskDescriptions(regExpSubjectDefinitions),
];
