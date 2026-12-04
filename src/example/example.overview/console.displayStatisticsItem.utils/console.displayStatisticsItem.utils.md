## Console display statistics items

This module supplies the overview-specific arrow functions used by
`ConsoleDisplayStatistics`:

- `formatStatistics` formats `OverviewStatistics`, using the short form for
  unfocused lines and the detailed form for the focused line. The root line is
  rendered in the detailed form.
- `formatStatisticsDetails` returns the lines shown below an expanded
  taskDescription (see `OverviewTaskDescriptionStatisticsItem`) and no lines
  for aggregated statistics.
- `getStatisticsColor` colors a subject by its learning state and aggregated
  statistics by their dominant learning state.
- `compareStatistics` sorts subjects by decreasing mastery and aggregated
  statistics by learned share, learning share, and then increasing not-learned
  share. Equal values retain their original order. Shares are normalized by
  the sum of `notLearned`, `learning`, `learned`, and `forRepeat`; a sum of
  zero produces a share of zero.

The formatter determines the item type with `isOverviewTaskDescriptionStatisticsItem`
and delegates to `formatTaskDescriptionStatistics` or
`formatAggregatedStatistics`. Only a focused line shows additional details, except for the root line, which
always uses the detailed form. A child's id or label is followed by a
colon colored by `getStatisticsColor`.

### OverviewAggregatedStatisticsItem

- Every aggregated line starts with a selection indicator derived from
  `selectionState`, followed by the number of subjects whose ids are
  selected, shown in italics (`selectedColor`). Only the focused form
  precedes the number with the likewise italic `selected: `. The indicator is a three-character text
  taken from `selectionStateIndicators` in `console.constants.ts`:
  `implicitNoSelection` is three spaces, `implicitSelection` and
  `implicitFullSelection` are `[*]`, `explicitSelectionUnselections` and
  `explicitSelection` are `[+]`, and `explicitUnselection` is `[-]`. The
  states `implicitFullSelection`, `explicitSelection` and
  `explicitUnselection` are weakly highlighted with a slight yellow
  background (`selectionHighlightColor`). Unfocused lines show the indicator
  text in gray (`unfocusedSelectionColor`) whatever the state is; the
  background highlight is kept.
- The short form contains the numbers of `notLearned`, `learning`, `learned`
  and `forRepeat`, followed by
  `convertMillisecondsToShortHumanReadable(lastRepetitionBefore)` (for example
  `10h`). The focused form shows
  `${convertMillisecondsToHumanReadable(lastRepetitionBefore)} before`. The
  `lastRepetitionBefore` of aggregated statistics is the minimum of all
  taskDescriptions that have been trained before. If none has been trained, it
  is `undefined` and `neverTrained` (`never trained`, defined in
  `console.constants.ts`) is shown instead in the focused form and in short form it is not displayed. Each number has the color of its
  learning state and the state names are omitted.
- In the focused form, every number is preceded by its learning state in
  separate words, for example `not learned: 153`. All data is separated by
  commas. Labels and all other text without a color of its own are displayed
  normally, never dimmed.

### OverviewTaskDescriptionStatisticsItem

- The short form contains
  `${Math.round(mastery * 100)}%`, colored by the learning state, without
  brackets or the state name, followed by
  `convertMillisecondsToShortHumanReadable(lastRepetitionBefore)` (for example
  `10h`), or `neverTrainedShort` (`-`) if `lastRepetitionBefore` is infinite.
- The focused form contains
  `${learningState} (${Math.round(mastery * 100)}%)`, all colored by the
  learning state, followed by
  `${numberOfRepetitions}x ${convertMillisecondsToHumanReadable(lastRepetitionBefore)} before`.
  If `lastRepetitionBefore` is infinite, only `${numberOfRepetitions}x` is
  shown. Other values, such as `lastMastery` and `lastCorrectness`, are
  appended as `name: value`, with camel-case names transformed into separate
  words, for example `last mastery: 0.5`.
- `examinations` is not part of the focused form. Instead
  `formatStatisticsDetails` returns one line per examination, the most recent
  first: `${convertMillisecondsToHumanReadable(examinedBefore)} before: correct` or
  `${convertMillisecondsToHumanReadable(examinedBefore)} before: incorrect`. A confusion is appended as
  `, was confused with ${wasConfusedWith.join(', ')}`. The labels of the
  confused taskDescriptions are already resolved like the label of every
  taskDescription (an id that has no taskDescription anymore stays an id). An
  examination is correct from `correctnessThreshold` (defined in
  `utils.constants.ts`) on. The whole line is green
  (`correctExaminationColor`) if it is correct and red
  (`incorrectExaminationColor`) otherwise. The examinations are the ones
  counted in `numberOfRepetitions`, so they also contain the examinations of
  the taskDescriptions the taskDescription is a parent of.

### Development tools

`OverviewExamination.developmentResult` is not displayed.
`formatStatisticsDetails` must keep returning exactly one line per entry of
`examinations` in the same order, because the development tools map the
`detailIndex` of the focus to the entry of `examinations` (see
`console.development.md`).
