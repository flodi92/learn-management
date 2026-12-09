# learn-management

TypeScript project for generating learning tasks and scheduling their spaced
repetition. A scheduler suggests which task descriptions to practice next based
on a memory model of the saved results, an overview shows the learning progress
grouped by category, relevance and subject, and a task presenter asks the
tasks.

The core in `src/` is generic. Visualization, task subject and database are
injected. `src/example/` shows one possible setup: regular expression tasks,
a console interface and an SQLite database (`regExp.sqlite`).

## Getting started

```
npm install
npm run start-regExp     # learn regular expressions in the console
npm run start-overview   # console demo of the statistics overview
npx vitest run           # tests
npx tsc                  # type-check
```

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
