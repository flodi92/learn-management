# Project Guidelines

TypeScript (ESM, `strict`) project for generating learning tasks and scheduling spaced repetition. See the Documentation Index below.

## Code Style

- Formatting is handled by Prettier (`.prettierrc`: single quotes, one attribute per line). Run `npm run prettify` after larger edits.
- Shared domain types live in [src/model.ts](../src/model.ts); shared helpers in [src/utils.ts](../src/utils.ts).
- Do not write comments unless explicitly asked.
- Everything must be type-safe, but add type annotations only where TypeScript cannot infer the type. Let types be inferred otherwise, e.g. do not annotate the return type of a function that returns an already typed value, or the type of a variable assigned an already typed value.

## Naming Conventions

Follow the style of the surrounding files.

**Files and folders**

- camelCase with dot-separated segments: `<module>.<name>[.<kind>].<ext>`. Kinds are e.g. `model`, `constants`, `utils`, `main`, `test`.
- One main export per file, the file is named like it. Tests, docs and folders are named after what they cover and sit next to it.
- Folders are `<module>.<topic>/`, those in `src/example/` start with `example.`.

**Identifiers**

- PascalCase for classes, interfaces, types and type parameters (descriptive words, `T` only for pass-through helpers); camelCase for everything else, including constants and string-literal values. No enums, no UPPER_SNAKE_CASE, no default exports.
- Functions are arrow functions with verb-first names (`compute…`, `get…`, `determine…`, `is…` for predicates). Exception: development tools start with the prefix `development` instead (see Development Tools).
- Prefix a module's types with the module name (`RegExpTaskDescription`); parameter-object types are `<FunctionName>Props`.
- Collections are plural, counts are `numberOf…`, booleans read as statements (`isFocused`), units are part of the name (`…Days`), backing fields of accessors start with `_`.
- Spell it `regExp` and `dataBase`.
- Tests: `describe` names the unit under test, `it` describes behavior in third person.

## Architecture

Everything in `src/` except `src/example/` is generic: it makes no assumptions about how things are visualized, which tasks or subjects are learned, or which database is used. Those concerns are injected through abstractions such as `TaskPresenter`, `SaveDataBase` and `Overview<Subject>`.

- `src/learnScheduler/` – scheduling of learn sessions.
- `src/overview/` – learning progress statistics, grouped by relevance/category.
- `src/userInterface/` – abstract presentation of tasks.
- `src/development/` – generic part of the development tools (see Development Tools).
- `src/example/` – examples of how the generic implementations can be used, runnable via the npm scripts below. Every choice made there is just one possible way and can be replaced, e.g. a web app could display things differently and tasks for other subjects could be created:
  - `example.dataBase/` – how a database is created (SQLite) and how the development tools manipulate it (`sqlite.development.ts`).
  - `example.overview/` – how statistics are displayed on the console; `console.development/` contains the console part of the development tools.
  - `example.tasks/regExp/` – which tasks could be used (regular expressions) and how they are displayed on the console.
- Put anything specific to visualization, a task subject or a database into `src/example/`, never into generic code. Generic code must not import from `src/example/`.
- Import direction for `src/example/`: files inside `src/example/` may import from anywhere else, but nothing outside `src/example/` may import from it. The only reference to `src/example/` from outside can be commands in `package.json`.

## Development Tools

Development tools manipulate the saved results of a running app (shift all timestamps back, insert a result, change the correctness or the timestamp of a result) to try out the scheduler and the overview. They are optional: only if the programmer passes a `Development` implementation to `Starter` are their shortcuts active. Without it they have no effect and cause no errors. Keep them clearly separated from the normal purpose code.

**Prefix system**

- Everything that exists only for the development tools gets the prefix `development` (camelCase: methods, properties, functions, constants, e.g. `developmentParseInput`, `developmentReloadStatistics`) or `Development` (PascalCase: classes, interfaces and types, e.g. `DevelopmentActions`; module-prefixed types put it after the module name, e.g. `OverviewDevelopment`, `ConsoleDevelopmentDisplayStatistics`). The prefix replaces the verb-first rule for functions.
- Members that development tools add to normal purpose classes, types or files must have the prefix (e.g. `Overview.developmentActions`, `OverviewExamination.developmentResult`, `ConsoleDisplayStatistics.developmentGetHelpLines`, `Starter.developmentConnect`). They are small hooks that only delegate to the development code.
- Members of a class or interface that is itself a development class (`Development`, `DevelopmentActions`, `SQLiteDevelopment`, `ConsoleDevelopmentDisplayStatistics`) do not repeat the prefix.
- Files and folders that contain only development code have `development` in their name: `src/development/`, `sqlite.development.ts`, `overview.development.model.ts`, `console.development/`, `console.developmentHandleAnswer.ts`.
- Normal purpose code must not contain development logic. Where it needs a hook, the hook is inert by default (e.g. `developmentGetHelpLines` returns no lines) and the logic lives in a subclass or a function in a development file.
- Generic development logic (not specific to the console or SQLite) goes into `src/development/` and generic overview code, console input and views into `src/example/example.overview/console.development/`, SQL into `src/example/example.dataBase/sqlite.development.ts`. The normal rules of the Architecture section apply.
- In markdown files, the development part has its own section ("Development tools") at the end of the file or its own file, never mixed into the explanation of the normal behavior.

## Build and Test

- Tests: `npx vitest run` (vitest with globals; auto-approved in `.vscode/settings.json`). `npm test` starts watch mode, so avoid it.
- Type-check: `npx tsc` (uses `noEmit` in `tsconfig.json`; auto-approved in `.vscode/settings.json`).
- Run examples: `npm run start-overview`, `npm run start-regExp`.
- Format: `npm run prettify`.

## Conventions

- Run `npx tsc` after every code change to verify there are no type errors in the whole project.
- Add or update vitest tests when changing scheduler or statistics logic.
- Keep changes small and focused; don't refactor unrelated code.
- Prefer arrow functions. Try to avoid the function key word.
- Keep the language of an existing file when editing it. Code and identifiers are English.
- Never stage or commit changes (no `git add`, `git commit`, `git stash` or similar), not even when a task seems finished. Leave all changes uncommitted in the working tree for the user to review.
- Prefer whitelisted terminal commands (see `chat.tools.terminal.autoApprove` in `.vscode/settings.json`). Use a command that is not whitelisted, and therefore needs the user's permission, only if the task cannot be done with whitelisted commands or other tools.
- Never use `git stash` or `git checkout`, not even to compare test results against the baseline. Instead, to test the committed code, create a temporary worktree with `git worktree add --detach <tmpDir> HEAD`, symlink `node_modules` into it, run the tests there, and remove it afterwards with `git worktree remove --force <tmpDir>`. If that is not possible, read the failing test output directly instead of asking the user for permission.
- `python3` is auto-approved in the terminal. Use it only to read or edit files of this project that you could also read or edit with other tools, never files or folders on the Context Blacklist below, and never for anything else (no network access, no files outside the project, no other commands).
- `node` is auto-approved in the terminal and follows the same rule as `python3`: use it only to read or edit files of this project that you could also read or edit with other tools, never files or folders on the Context Blacklist below, and never for anything else. Do not use ad-hoc `node` or `npx tsx` scripts to check behavior; write or run a vitest test instead.
- When creating a new type (interface, type alias or class) that is or could potentially be used in another file, extract it to an appropriate file with the suffix `.model.ts`.
- When creating a utils function or type guard, extract it to an appropriate file with the suffix `.utils.ts`, or to a new file in a folder with the suffix `.utils`, next to the client file. If it is generic, put it in a top-level file in `src/` (e.g. [utils.ts](../src/utils.ts)). If it is specific to the types and behaviour of the client file, put it close to the client file.
- When a task calls for creating a new constant, extract it to an appropriate file with the suffix `.constants.ts` next to the client file, in the same way as for `.model.ts` and `.utils.ts` files above.
- Whenever you change, rename, move or delete a file or symbol that is mentioned in a markdown file, update that markdown file accordingly (search the markdown files for its name). Markdown files on the Context Blacklist are excluded.
- Whenever you add a markdown file, link it with a one-line description in the Documentation Index below, in the matching group (create a group if none fits). Update or remove the entry when the file is changed in purpose, renamed or deleted. Exception: files covered by the Context Blacklist are not linked.

## Context Blacklist

Do not read, search, link or use as context, unless the user explicitly names the file in the prompt:

- everything in `wiki/`
- everything in `drafts/`
- every file ending with `.todo.md`
- `src/learnSchedulerOld/learnScheduler.utils/getMastery.md`

Also exclude these paths from codebase-wide searches and summaries.

## Documentation Index

Read the relevant file before working in the corresponding area.

**Project**

- [README.md](../README.md) – short project description, how to run it and the hidden development shortcuts.

**Learn scheduler**

- [src/learnScheduler/learnScheduler.md](../src/learnScheduler/learnScheduler.md) – how `LearningScheduler` selects subjects for the next session and the principles behind it.

**Overview**

- [src/example/example.overview/console.displayStatistics/console.displayStatistics.md](../src/example/example.overview/console.displayStatistics/console.displayStatistics.md) – `ConsoleDisplayStatistics`: rendering of the recursive statistics tree in the console. It is important that this files does not make any assumptions about which data is included by statistics if that is the case use `console.displayStatisticsItem.utils.md`
- [src/example/example.overview/console.displayStatisticsItem.utils/console.displayStatisticsItem.utils.md](../src/example/example.overview/console.displayStatisticsItem.utils/console.displayStatisticsItem.utils.md) – formatting, coloring and sorting functions for statistics items.

**Development tools**

- [src/development/development.md](../src/development/development.md) – generic part of the development tools: `Development`, `DevelopmentActions`, the commands and how `Starter` and `Overview` connect them.
- [src/example/example.overview/console.development/console.development.md](../src/example/example.overview/console.development/console.development.md) – console part of the development tools: key shortcuts, views and `ConsoleDevelopmentDisplayStatistics`.

**RegExp tasks**

- [src/example/example.tasks/regExpOld/regExp.md](../src/example/example.tasks/regExpOld/regExp.md) – **guidelines for authoring regExp tasks and examples; follow when adding or editing them.**
- [src/example/example.tasks/regExp/regExp.tasks/regExp.md](../src/example/example.tasks/regExp/regExp.tasks/regExp.md) – **consistency checks for `regExp.taskDescriptions.ts`; follow when asked to check it for consistency.**
- [src/example/example.tasks/regExpOld/regExp.taskPresenter/regExp.taskPresenter.md](../src/example/example.tasks/regExpOld/regExp.taskPresenter/regExp.taskPresenter.md) – `RegExpTaskPresenter`: console interaction for classifying examples.
