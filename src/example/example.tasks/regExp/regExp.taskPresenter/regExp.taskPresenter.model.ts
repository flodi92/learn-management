import {
  RegExpNormalTaskDescription,
  RegExpTaskDescription,
} from '../regExp.tasks/regExp.model';

export type Example = {
  text: string;
  alternative: string;
  isPositive: boolean;
  answer?: 'positive' | 'negative';
};

export type Confusion = {
  example: Example;
  linkedTaskDescription: RegExpNormalTaskDescription;
};

export type DetermineConfusionsProps = {
  taskDescription: RegExpNormalTaskDescription;
  examples: Example[];
  allTaskDescriptions: RegExpTaskDescription[];
};
