import chalk from 'chalk';
import { LearningState } from '../../model';
import { SelectionState } from '../../overview/overview.model';

const greenArray = [47, 140, 58] as const;
const redArray = [166, 26, 26] as const;

export const mixColor = (value: number) => {
  if (!Number.isFinite(value)) return chalk.dim;
  value = Math.max(0, Math.min(1, value));
  const [r, g, b] = Array.from({ length: 3 }).map((_, idx) => {
    const greenPart = greenArray[idx];
    const redPart = redArray[idx];
    return Math.round(greenPart * value + redPart * (1 - value));
  });

  return chalk.rgb(r, g, b);
};

const green = mixColor(1);
const red = mixColor(0);

export const learningStateColors: Record<
  LearningState,
  (text: string) => string
> = {
  notLearned: chalk.dim,
  learningForRepeat: chalk.hex('#b52aa9'),
  learning: chalk.hex('#4042ad'),
  forRepeat: chalk.hex('#00b59d'),
  learned: green,
};

export const headingColor = chalk.bold.italic;
export const focusPointerColor = chalk.yellow;
export const helpColor = chalk.gray;

export const selectionStateIndicators: Record<
  SelectionState,
  { text: string; isHighlighted: boolean }
> = {
  implicitNoSelection: { text: '   ', isHighlighted: false },
  implicitSelection: { text: '[*]', isHighlighted: false },
  implicitFullSelection: { text: '[*]', isHighlighted: true },
  explicitSelectionUnselections: { text: '[+]', isHighlighted: false },
  explicitSelection: { text: '[+]', isHighlighted: true },
  explicitUnselection: { text: '[-]', isHighlighted: true },
};

// Shown instead of the last repetition if no taskDescription has been trained.
export const neverTrained = 'never trained';

export const correctExaminationColor = green;
export const incorrectExaminationColor = red;

export const selectionHighlightColor = chalk.bgHex('#4a4827');
export const selectedColor = chalk.italic;
export const sumColor = chalk.gray.bold;
export const unfocusedSelectionColor = chalk.gray;

// Number of children shown for each element, further children are loaded in steps of this size.
export const numberOfInitiallyShownChildren = 15;
export const ellipsis = '…';

// Opacity of all layers that do not contain the focused line.
export const inactiveOpacity = 0.8;

// A terminal cannot render partial opacity, so the faint style is used instead.
export const inactiveColor = (text: string): string =>
  inactiveOpacity < 1 ? chalk.dim(text) : text;
