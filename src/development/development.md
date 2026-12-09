## Development tools

Development tools manipulate the saved results of a running app, e.g. to try
out the scheduler and the overview with results of past days. They are
optional and clearly separated from the normal purpose code (see
"Development Tools" in `.github/copilot-instructions.md` for the prefix
system). This file describes the generic part, the console part is described
in `console.development.md`.

### Activation

The programmer passes a `Development` implementation as the last argument of
`Starter`. Without it nothing changes: `Overview.developmentActions` stays
`undefined`, the display does not receive a development object and all
shortcuts are ignored without an error.

With it, `Starter.developmentConnect` creates a `DevelopmentActions` and assigns
it to `Overview.developmentActions`. `OverviewDisplaySelectableComputedStatistics`
passes it on together with `reloadStatistics` as the object
`OverviewDevelopment` (`overview.development.model.ts`) to the optional fourth
argument of `DisplayComputedStatistics`. `askForNumberOfTaskDescriptions` of
an `Overview` implementation can read `developmentActions` directly.

### Development

`Development` (`development.ts`) is the interface for manipulating the data
base. Timestamps are milliseconds, `taskDescriptionId` is the id of the
result's own taskDescription.

- `shiftAllTimestampsBack(timespan)` subtracts the timespan in milliseconds
  from every timestamp.
- `insertResult(taskDescriptionId, timestamp, correctness)` adds a result.
- `deleteResult(taskDescriptionId, timestamp)` removes the result that has
  this id and timestamp.
- `changeResultCorrectness(taskDescriptionId, timestamp, correctness)` and
  `changeResultTimestamp(taskDescriptionId, timestamp, newTimestamp)` change
  the result that has this id and timestamp.

`SQLiteDevelopment` (`sqlite.development.ts`) implements it on the same data
base file as `SQLiteDataBase` (`SQLiteDataBase.path`) with a connection of its
own. Every manipulation is committed immediately. The `change…` methods throw
if no result matches.

### DevelopmentActions

`DevelopmentActions` (`development.actions.ts`) is what a user interface calls.
It knows neither a console nor a data base. After every successful
manipulation it calls `reloadData`, which `Starter` implements as
`restoreFromSaveData`, so the scheduler continues with the manipulated data
base. A failing manipulation does not reload.

- `shiftAllDatesBack(timespanMilliseconds)` (used by `dt` and `dg…`) passes the timespan to
  `shiftAllTimestampsBack`.
- `executeResultCommand(result, command)` applies a `DevelopmentResultCommand`
  (`development.model.ts`) to a `TimedResult` and returns the result as it is
  after the change, so the user interface can find it again:
  - `insertResultNow(taskDescriptionId)` (not a command, no examination
    needed) inserts a correct result for a taskDescription with the current
    time.
  - `insertResult` inserts a result for the same taskDescription with
    correctness `developmentInsertedResultCorrectness` (1) and the timestamp
    of the given result. Results with equal id and timestamp cannot be told
    apart by the data base; the `change…` methods of `SQLiteDevelopment`
    manipulate the newest of them, which is the one shown first.
  - `toggleCorrectness` sets the correctness to 0 if it is greater than
    `correctnessThreshold` (0.5, `utils.constants.ts`) and to 1 otherwise.
  - `deleteResult` deletes the result and returns `undefined`.
  - `changeCorrectness` sets the given correctness.
  - `changeTimestamp` sets the timestamp to now minus `millisecondsBeforeNow`
    (not relative to the old timestamp).

`developmentParseTimespan` (`3d`, `5h`, `6m`, whole numbers, case
insensitive) and `developmentParseCorrectness` (`30%`, 0 to 100) in
`development.utils.ts` parse the values a user interface asks for.
Constants are in `development.constants.ts`.

### Identifying the result of an examination

The detail lines of a taskDescription are its examinations, including the
ones of the taskDescriptions it is a parent of. So that a user interface can
manipulate the result behind a line, `OverviewExamination.developmentResult`
references the `TimedResult` of that examination, with the id of the
taskDescription the result was recorded for. It is not displayed. Examinations
without it (e.g. in hand-written example data) cannot be manipulated.

### Reloading

`OverviewDevelopment.reloadStatistics` creates the statistics again from the
current results (`Overview.displayStatistics` gets them through the function
`getResults`, which `Starter` implements as `() => scheduler.results`) and
keeps the selection of the user. The display shows the returned statistics and
decides itself which line stays focused.
