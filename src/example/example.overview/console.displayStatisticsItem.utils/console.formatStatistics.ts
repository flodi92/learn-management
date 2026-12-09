import { learningStates } from '../../../model';
import {
  OverviewAggregatedStatisticsItem,
  OverviewExamination,
  OverviewStatistics,
  OverviewTaskDescriptionStatisticsItem,
  SelectionState,
} from '../../../overview/overview.model';
import { correctnessThreshold } from '../../../utils.constants';
import {
  convertMillisecondsToHumanReadable,
  convertMillisecondsToShortHumanReadable,
} from '../../../utils';
import {
  correctExaminationColor,
  incorrectExaminationColor,
  learningStateColors,
  neverTrained,
  selectedColor,
  selectionHighlightColor,
  selectionStateIndicators,
  unfocusedSelectionColor,
} from '../console.constants';

const summarizedTaskDescriptionKeys = new Set<string>([
  'id',
  'label',
  'mastery',
  'lastRepetitionBefore',
  'numberOfRepetitions',
  'learningState',
  'examinations',
]);

export const isCamelCaseKey = (text: string) => /^[a-z][a-zA-Z\d]*$/.test(text);

// "forRepeat" -> "for repeat"
export const camelCaseToWords = (text: string): string =>
  isCamelCaseKey(text)
    ? text.replace(/([a-z\d])([A-Z])/g, '$1 $2').toLowerCase()
    : text;

export const isOverviewTaskDescriptionStatisticsItem = (
  statistics: OverviewStatistics,
): statistics is OverviewTaskDescriptionStatisticsItem => 'id' in statistics;

const formatPercent = (value: number) => `${Math.round(value * 100)}%`;

const formatLabeledValue = (key: string, value: unknown) =>
  `${camelCaseToWords(key)}: ${key === 'lastMastery' && typeof value === 'number' ? formatPercent(value) : String(value)}`;

const formatSelectionState = (
  selectionState: SelectionState,
  isFocused: boolean,
): string => {
  const { text, isHighlighted } = selectionStateIndicators[selectionState];
  const highlighted = isHighlighted ? selectionHighlightColor(text) : text;
  return isFocused ? highlighted : unfocusedSelectionColor(highlighted);
};

const formatAggregatedStatistics = (
  statistics: OverviewAggregatedStatisticsItem,
  isFocused: boolean,
): string => {
  const counts = learningStates.map((state) =>
    isFocused
      ? learningStateColors[state](formatLabeledValue(state, statistics[state]))
      : learningStateColors[state](String(statistics[state])),
  );
  const lastRepetition =
    statistics.lastRepetitionBefore === undefined
      ? isFocused
        ? neverTrained
        : undefined
      : isFocused
        ? `${convertMillisecondsToHumanReadable(statistics.lastRepetitionBefore)} before`
        : convertMillisecondsToShortHumanReadable(
            statistics.lastRepetitionBefore,
          );
  const selected = selectedColor(String(statistics.selected));
  const selectedText = isFocused
    ? `${selectedColor('selected: ')}${selected}`
    : selected;
  const lastRepetitionText = lastRepetition ? ` | ${lastRepetition}` : '';
  const formatted = `${selectedText} of ${counts.join(isFocused ? ', ' : ' ')}${lastRepetitionText}`;
  return `${formatSelectionState(statistics.selectionState, isFocused)} ${formatted}`;
};

const formatTaskDescriptionStatistics = (
  statistics: OverviewTaskDescriptionStatisticsItem,
  isFocused: boolean,
): string => {
  const color = learningStateColors[statistics.learningState];
  const mastery = formatPercent(statistics.mastery);
  if (!isFocused) {
    return Number.isFinite(statistics.lastRepetitionBefore)
      ? `${color(mastery)} ${convertMillisecondsToShortHumanReadable(statistics.lastRepetitionBefore)}`
      : color(mastery);
  }

  const repetitions = Number.isFinite(statistics.lastRepetitionBefore)
    ? `${statistics.numberOfRepetitions}x ${convertMillisecondsToHumanReadable(statistics.lastRepetitionBefore)} before`
    : `${statistics.numberOfRepetitions}x`;
  const summary = [
    color(`${camelCaseToWords(statistics.learningState)} (${mastery})`),
    repetitions,
  ].join(' ');
  const otherValues = Object.entries(statistics)
    .filter(([key]) => !summarizedTaskDescriptionKeys.has(key))
    .map(([key, value]) => formatLabeledValue(key, value));
  return [summary, ...otherValues].join(', ');
};

export const formatStatistics = (
  statistics: OverviewStatistics,
  isFocused: boolean,
): string =>
  isOverviewTaskDescriptionStatisticsItem(statistics)
    ? formatTaskDescriptionStatistics(statistics, isFocused)
    : formatAggregatedStatistics(statistics, isFocused);

const formatExamination = ({
  examinedBefore,
  correctness,
  wasConfusedWith,
}: OverviewExamination): string => {
  const isCorrect = correctness >= correctnessThreshold;
  const confusion =
    wasConfusedWith.length > 0
      ? `, was confused with ${wasConfusedWith.join(', ')}`
      : '';
  const color = isCorrect ? correctExaminationColor : incorrectExaminationColor;
  return color(
    `${convertMillisecondsToHumanReadable(examinedBefore)} before: ${isCorrect ? 'correct' : 'incorrect'}${confusion}`,
  );
};

// One line per examination of a taskDescription, aggregated statistics have no details.
export const formatStatisticsDetails = (
  statistics: OverviewStatistics,
): string[] =>
  isOverviewTaskDescriptionStatisticsItem(statistics)
    ? statistics.examinations.map(formatExamination)
    : [];
