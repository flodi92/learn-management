import chalk from 'chalk';
import { learningStates } from '../../../model';
import {
  OverviewAggregatedStatisticsItem,
  OverviewExamination,
  OverviewStatistics,
  OverviewTaskDescriptionStatisticsItem,
  SelectionState,
} from '../../../overview/overview.model';
import { isNotUndefined } from '../../../utils';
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
  sumColor,
  selectionHighlightColor,
  selectionStateIndicators,
  unfocusedSelectionColor,
  mixColor,
} from '../console.constants';

const summarizedTaskDescriptionKeys = new Set<string>([
  'id',
  'label',
  'mastery',
  'lastRepetitionBefore',
  'numberOfRepetitions',
  'learningState',
  'examinations',
  'halfTimeDays',
  'learnedIn',
  'isIntroduction',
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

const formatGlobalPercent = (value: number): string =>
  Number.isFinite(value) ? `${Math.round(value * 100)}%` : '-';

const colorKeep0Percent = (value: number, text: string): string =>
  !Number.isFinite(value)
    ? mixColor(value)(text)
    : value === 0
      ? mixColor(1)(text)
      : mixColor(0)(text);

const formatGlobalStatistics = (
  statistics: OverviewAggregatedStatisticsItem,
): string | undefined => {
  const { globalStatistics } = statistics;
  if (!globalStatistics) return undefined;

  const maximizeTowards1 = globalStatistics.maximizeTowards1
    .map(([id, value]) => {
      const percent = formatGlobalPercent(value);
      return mixColor(value)(`${camelCaseToWords(id)}: ${percent}, `);
    })
    .join('');

  const keep0 = globalStatistics.keep0
    .map(([id, value], idx, { length }) => {
      const percent = formatGlobalPercent(value);
      const isLast = idx + 1 === length;
      return colorKeep0Percent(
        value,
        `${camelCaseToWords(id)}: ${percent}${isLast ? '' : ', '}`,
      );
    })
    .join('');

  const sections = [maximizeTowards1, keep0].filter(isNotUndefined);

  return sections.length ? sections.join(' ') : undefined;
};

// "0/5" is shortened to "5", the number of selected values is always italic.
const formatSelectedOfTotal = (selected: number, total: number): string =>
  selected === 0
    ? String(total)
    : `${selectedColor(String(selected))}/${total}`;

const formatLearnedIn = (
  learnedIn: number | undefined,
  isFocused: boolean,
): string | undefined => {
  if (learnedIn === undefined) return undefined;
  return isFocused
    ? `learned in ${convertMillisecondsToHumanReadable(learnedIn)}`
    : `in ${convertMillisecondsToShortHumanReadable(learnedIn)}`;
};

const formatAggregatedStatistics = (
  statistics: OverviewAggregatedStatisticsItem,
  isFocused: boolean,
): string => {
  // In the focused form every comma has the color of the category before it.
  const countsText = learningStates
    .map((state) => {
      const color = learningStateColors[state];
      const count = formatSelectedOfTotal(
        statistics.selectedByLearningState[state] ?? 0,
        statistics[state] ?? 0,
      );
      const comma = isFocused ? color(',') : '';
      return `${color(isFocused ? `${camelCaseToWords(state)}: ${count}` : count)}${comma}`;
    })
    .join(' ');
  const total = learningStates.reduce(
    (sum, state) => sum + (statistics[state] ?? 0),
    0,
  );
  const sumValue =
    isFocused && statistics.selected > 0
      ? `${selectedColor(`${statistics.selected} selected`)} of ${total}`
      : formatSelectedOfTotal(statistics.selected, total);
  const sumText = sumColor(`Σ ${sumValue}${isFocused ? ',' : ''}`);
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
  const timing = [
    lastRepetition,
    formatLearnedIn(statistics.learnedIn, isFocused),
  ]
    .filter(Boolean)
    .join(isFocused ? ', ' : ' ');
  const formatted = [countsText, sumText, timing].filter(Boolean).join(' ');
  return `${formatSelectionState(statistics.selectionState, isFocused)} ${formatted}`;
};

const formatTaskDescriptionStatistics = (
  statistics: OverviewTaskDescriptionStatisticsItem,
  isFocused: boolean,
): string => {
  const color = learningStateColors[statistics.learningState];
  const mastery = formatPercent(statistics.mastery);
  if (!isFocused) {
    const shortHalfTimeDays = Number.isFinite(statistics.halfTimeDays)
      ? Number(statistics.halfTimeDays.toFixed(1))
      : undefined;
    const halfTimeDaysText =
      shortHalfTimeDays === undefined ? undefined : `◒ ${shortHalfTimeDays}d`;
    const lastRepetitionText = Number.isFinite(statistics.lastRepetitionBefore)
      ? convertMillisecondsToShortHumanReadable(statistics.lastRepetitionBefore)
      : undefined;
    return [
      color(mastery),
      `${statistics.numberOfRepetitions}x`,
      lastRepetitionText,
      halfTimeDaysText,
      formatLearnedIn(statistics.learnedIn, isFocused),
    ]
      .filter(Boolean)
      .join(' ');
  }

  const halfTimeDays = Number.isFinite(statistics.halfTimeDays)
    ? Number(statistics.halfTimeDays.toFixed(1))
    : undefined;
  const halfTimeText =
    halfTimeDays === undefined
      ? undefined
      : `half time: ${halfTimeDays} ${halfTimeDays === 1 ? 'day' : 'days'}`;

  const learnedInText = formatLearnedIn(statistics.learnedIn, isFocused);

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
  return [summary, halfTimeText, learnedInText, ...otherValues]
    .filter(Boolean)
    .join(', ');
};

export const formatStatistics = (
  statistics: OverviewStatistics,
  isFocused: boolean,
): string =>
  isOverviewTaskDescriptionStatisticsItem(statistics)
    ? formatTaskDescriptionStatistics(statistics, isFocused)
    : formatAggregatedStatistics(statistics, isFocused);

const formatExamination = (
  { examinedBefore, correctness, wasConfusedWith, result }: OverviewExamination,
  taskDescriptionId?: string,
): string => {
  const isCorrect = correctness >= correctnessThreshold;
  const confusion =
    wasConfusedWith.length > 0
      ? `, was confused with ${wasConfusedWith.join(', ')}`
      : '';
  const resultTaskDescriptionId = result?.id;
  const resultIdSuffix =
    resultTaskDescriptionId !== undefined &&
    taskDescriptionId !== undefined &&
    resultTaskDescriptionId !== taskDescriptionId
      ? ` by ${resultTaskDescriptionId}`
      : '';
  const color = isCorrect ? correctExaminationColor : incorrectExaminationColor;
  return color(
    `${convertMillisecondsToHumanReadable(examinedBefore)} before: ${isCorrect ? 'correct' : 'incorrect'}${resultIdSuffix}${confusion}`,
  );
};

// One line per examination of a taskDescription.
export const formatStatisticsDetails = (
  statistics: OverviewStatistics,
): string[] =>
  isOverviewTaskDescriptionStatisticsItem(statistics)
    ? statistics.examinations.map((examination) =>
        formatExamination(examination, statistics.id),
      )
    : [formatGlobalStatistics(statistics)].filter(isNotUndefined);
