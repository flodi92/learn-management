# learn-management

This is a TypeScript project for generating learning tasks and scheduling their spaced
repetition. A scheduler suggests which task descriptions to practice next based
on a memory model of the saved results, an overview shows the learning progress
grouped by category, relevance and subject, and a task presenter asks the
tasks.

The core in `src/` is generic. Visualization, task subject and database are
injected. `src/example/` shows one possible setup: regular expression tasks,
a console interface and an SQLite database (`regExp.sqlite`) or, alternatively,
a JSON file.

To learn more about the scheduling logic see [learningScheduler.md](./src/learnScheduler/learnScheduler.md).

## Getting started

```
npm install
npm run start-regExp     # learn regular expressions in the console
npm run start-json -- -p my/path.json   # same, saving to a JSON file
npm run start-overview   # console demo of the statistics overview
npx vitest run           # tests
npx tsc                  # type-check
```

## Saving to a JSON file

`npm run start-json` runs the regExp example with `JSONDataBase` and
`JSONDevelopment` instead of the SQLite database. The file is given with `-p`
(or `--path`, or as a bare path):

```
npm run start-json -- -p my/path.json
```

- If the file does not exist, it is created (the folder must already exist). If
  it exists, its results are loaded and every answer is saved back into it.
- Use the `--` before `-p`, otherwise npm may take `-p` as its own flag
  (`--parseable`).
- The file is a JSON array of results (`id`, `correctness`, `timestamp` and
  optionally `wasConfusedWith`) in the order they were saved. The development
  shortcuts below edit the same file.
- It behaves like the SQLite setup, so only the storage differs.

## Development shortcuts

The regExp example starts with hidden development tools that manipulate the
saved results, e.g. to try out the scheduler with data from past days. They are
only active if a `Development` implementation is passed to `Starter` (see
`RegExpStarter`); otherwise the shortcuts have no effect.

| Shortcut | Where                           | Effect                                                                                                |
| -------- | ------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `dt`     | question prompt, overview       | asks for a timespan and sets all timestamps back (`3d`, `5h`, `6m`)                                   |
| `dg3d`   | question prompt, overview       | sets all timestamps back right away, without the extra view (also `dg2h`, `dg5m`)                     |
| `dn`     | focused examination in overview | inserts a correct result with the same timestamp; on a focused task description: a correct result now |
| `dc`     | focused examination in overview | toggles its correctness (above 0.5 becomes 0, otherwise 1)                                            |
| `dx`     | focused examination in overview | deletes its result                                                                                    |
| `d30%`   | focused examination in overview | sets its correctness to 30%                                                                           |
| `d3d`    | focused examination in overview | moves it to 3 days before now (also `d2h`, `d4m`)                                                     |

In the overview, expand a task description with the right arrow to focus its
examinations (the lines like `4 days before: correct`). Shortcuts are typed key
by key and run as soon as they are complete. Escape discards a pending input.
Details: `src/development/development.md` and
`src/example/example.overview/console.development/console.development.md`.

## Mastery snapshots

The scheduler includes a snapshot test that checks the output of
`getMasteryAndHalftime` against committed JSON snapshots:

- Inputs: `src/learnScheduler/snapshots/dataN.json`
- Expected outputs: `src/learnScheduler/snapshots/dataN.snapshot.json`

There are three npm scripts to work with these snapshot files.

### Update snapshots

Regenerate all `*.snapshot.json` files from the current implementation:

```
npm run mastery-snapshots
```

Use this after changing the algorithm in a way that is intended.

### Create a new snapshot input

Start an interactive JSON regExp session with the next free `dataN.json` file:

```
npm run new-mastery-snapshots
```

This is useful if you want to add a new snapshot test case (a new input file).
After creating/editing the input, run `npm run mastery-snapshots` to generate
the matching `dataN.snapshot.json`.

### Open an existing snapshot input

Open an existing `dataN.json` file in the same interactive JSON regExp session
so you can tweak it:

```
npm run open-mastery-snapshots -- 1
```

Notes:

- The index is the `N` in `dataN.json` (you can also pass `data1`).
- `dataN.snapshot.json` is the snapshot _output_ used by the vitest test; the
  interactive session should work with the corresponding input file `dataN.json`.
