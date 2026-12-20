## consistency checks

[regExp.taskDescriptions.ts](./regExp.taskDescriptions.ts) contains:

- `initialTaskDescriptions`: authored normal task descriptions
- `taskDescriptions`: normalized normal tasks plus generated introduction tasks

When asked to check consistency, run the checks below with `npx vitest run <file>` (never `npm test`, which starts watch mode), report each failing task description by its expression, and do not change task descriptions unless asked to.

Prompt example: `Check regExp.taskDescriptions.ts for consistency.`

### authored vs. derived attributes

In `initialTaskDescriptions`, only authored attributes are maintained manually:

- `expression`
- `positiveExamples`
- `negativeExamples`
- optional `confusedWith`
- optional `equalTo`
- optional `extraSubjects`

The following attributes are derived during normalization in [regExp.normalizeTaskDescription.ts](./regExp.utils/regExp.normalizeTaskDescription.ts):

- `subjects`: deduplicated `getSubjectsFromExpression(expression)` followed by `extraSubjects` (first occurrence wins)
  - character-class subject normalization in [regExp.subjects.ts](./regExp.utils/regExp.subjects.ts):
    - plain class without negation/range → `[xyz]`
    - class with range notation like `[0-9]` or `[a-z]` → `[x-z]`
    - negated class → `[^xyz]`
- `parents`: `getParentExpressions(...)` from the expression-derived subjects
- `categories`: deduplicated categories from the final `subjects`, using definitions in [regExp.subjectDefinitions.ts](./regExp.subjectDefinitions.ts)
- `relevance`: max relevance of all derived subjects
- `complexity`: `getComplexityOfExpression(expression)`

### checks

1. Expressions are unique – [regExp.taskDescriptions.test.ts](./regExp.taskDescriptions.test.ts)
   - every `initialTaskDescriptions` entry has a unique `expression` (source + flags)
   - run with `npx vitest run src/example/example.tasks/regExp/regExp.tasks/regExp.taskDescriptions.test.ts`

2. Examples fulfill their expression – [regExp.taskDescriptions.test.ts](./regExp.taskDescriptions.test.ts)
   - every positive example matches `expression`
   - no negative example matches `expression`
   - each task has at least one positive and one negative example
   - each task has at least four examples in total
   - run with the same command as check 1

3. `confusedWith` consistency – [regExp.taskDescriptions.test.ts](./regExp.taskDescriptions.test.ts)
   - at least 75% of task descriptions use a non-empty `confusedWith`
   - every `confusedWith` entry references the `expression` of another task description
   - confusion is symmetric (if A lists B, B lists A)
   - each confused pair is distinguishable by examples (one task’s positive appears as the other’s negative, or vice versa)
   - run with the same command as check 1

4. `equalTo` consistency – [regExp.taskDescriptions.test.ts](./regExp.taskDescriptions.test.ts)
   - every task listed in `equalTo` must use exactly the same positive and negative examples
   - run with the same command as check 1

5. Snapshot check for normalized output – [regExp.taskDescriptions.test.ts](./regExp.taskDescriptions.test.ts)
   - normalized `taskDescriptions` (including introduction tasks) must match [regExp.taskDescriptions.snapshot.json](./regExp.taskDescriptions.snapshot.json)
   - `variants` is intentionally omitted from the snapshot serialization
   - run with the same command as check 1
   - update snapshot intentionally with:
     - `UPDATE_SNAPSHOTS=1 npx vitest run src/example/example.tasks/regExp/regExp.tasks/regExp.taskDescriptions.test.ts`

More checks can be added in [regExp.taskDescriptions.test.ts](./regExp.taskDescriptions.test.ts). If new checks are added, also document them here.
