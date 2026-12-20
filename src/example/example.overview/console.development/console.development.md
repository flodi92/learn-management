## Console development tools

The console part of the development tools (see `development.md` for the
generic part). It is only active if `Starter` got a `Development`; otherwise
every shortcut described here is ignored.

### Shortcuts

All shortcuts start with `d`. In the statistics view the keys are read one by
one, a shortcut is executed as soon as it is complete and needs no enter. The
input typed so far is shown in the line `development input:` of the gray help
text. Escape, backspace and enter discard or shorten the pending input (enter
does not quit while there is pending input). Any other key discards it and is
handled as usual. Invalid input is discarded.

`developmentParseInput` (`console.development.utils.ts`) turns the typed
text into a `ConsoleDevelopmentInput` or tells that it is `incomplete` or
`invalid`:

- `dt`: set all timestamps back, see below. It works in the statistics view
  and, typed as the answer, in the view that asks for the number of
  taskDescriptions.
- `dg3d`, `dg2h`, `dg5m` do the same as `dt` with the timespan given in the
  shortcut: they apply it right away, without the shift view, and the view
  stays as it is (the statistics are reloaded).
- `dg-3d`, `dg-2h`, `dg-5m` do the reverse and move timestamps forward by the
  given amount.
- The following shortcuts work only if an examination (a detail line of a
  taskDescription) is focused, otherwise they have no effect. They manipulate
  the result behind that examination (see `development.md`):
  - `dn` inserts a correct result with the timestamp of the focused one. If a
    taskDescription line is focused instead, it inserts a correct result with
    the current time for that taskDescription, expands it and focuses the new
    result.
  - `dc` toggles the correctness (greater than 0.5: incorrect, otherwise
    correct).
  - `dx` deletes the result. The focus stays at the same line index, or moves
    to the last line if that line does not exist anymore.
  - `d30%` sets the correctness to 0.3 (whole percent from 0 to 100).
  - `d3d`, `d2h`, `d4m` set the time of the result to that many days, hours or
    minutes before now.

### Shift view

`developmentShiftAllDatesBackView` (`console.developmentShiftAllDatesBackView.ts`)
clears the console and shows the line "Data manipulation! How much time do you
want to set all timestamps back?", a gray line that explains the accepted
format (`3d`, `5h`, `6m`, empty input cancels) and the input prompt. A valid
timespan is applied with `DevelopmentActions.shiftAllDatesBack` (data base
manipulation and reload) and the view returns to the view it was opened from.
An invalid input is reported and asked again. `developmentHandleAnswer`
(`console.developmentHandleAnswer.ts`) opens the view from the answer of the
question for the number of taskDescriptions with the readline interface of
that question.

### ConsoleDevelopmentDisplayStatistics

`ConsoleDevelopmentDisplayStatistics` (`console.developmentDisplayStatistics.ts`)
extends `ConsoleDisplayStatistics` for `OverviewStatistics`.
`ConsoleOverview` uses it instead of the normal display if it receives an
`OverviewDevelopment`. The normal class only offers the protected members the
subclass needs and the hook `developmentGetHelpLines`, which the subclass uses
for the help text above the display.

- It reads the keys before the normal handler and passes on every key that is
  not part of a shortcut.
- The focused examination is the entry of `examinations` at the `detailIndex`
  of the focus, because the detail lines are the formatted `examinations` in
  the same order (`formatStatisticsDetails`).
- After a manipulation it shows the statistics from
  `OverviewDevelopment.reloadStatistics` and keeps the expansion, the group
  types and the selection. The focus follows the manipulated result (found by
  its id and timestamp): a new result is focused, a toggled or moved result
  stays focused even if it moves to another line. If the manipulation moves the
  taskDescription to another group of the path (e.g. to another learning state
  when the statistics are grouped by learning state), the display searches the
  reloaded statistics along the group types of the path, expands the path
  where the result is found and focuses it there. If it cannot be found at all,
  the focus stays where it was or, if that line does not exist anymore, falls
  back like in the normal display.
- `dt` pauses the key handling, opens the shift view with a readline interface
  of its own, then shows the reloaded statistics at the same focus and resumes
  the key handling.
