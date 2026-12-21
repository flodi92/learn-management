## Definition

`RegExpTaskPresenter` guides the user through `RegExpTaskDescription` items in the console. A task description is either an introduction (`isIntroduction: true`) or a normal task description (`isIntroduction: false`). Normal task descriptions support two examination modes defined by `scale` (`RegExpScale.Selection` and `RegExpScale.Writing`).

## Normal task descriptions: `Selection`

In `Selection` mode, behavior is unchanged: the presenter shows the task's regular expression in the header, then shows a shuffled subset of positive and negative examples (with at least one of each kind when available, limited by `maximumNumberOfShownExamples`). The user classifies each shown example as positive or negative with **↑/↓**, **←/→**, or **p/n**; pressing **Enter** checks the answers.

After checking, correctly classified examples are green, incorrectly classified examples are red. The presenter reports whether all answers are correct and, on incorrect answers, calculates `wasConfusedWith` from `confusedWith` via `determineConfusions` / `getConfusionMessage`.

## Normal task descriptions: `Writing`

In `Writing` mode, the presenter does not show the task expression in the header. Instead, it shows **all** positive and **all** negative examples and asks for a regular expression:

```text
TaskDescription 1/12:
positive: xyz
negative: abxyz, XYZ, x, xy

Which RegExp accepts all positive and rejects all negative examples?
```

The user types a regular expression between prefilled starting and ending `/`. In writing mode, **←/→** moves the input cursor within the pattern, **Backspace/Delete** remove characters around that cursor, and typing inserts at the cursor position. Press **Enter** to check; the entered expression is applied to every example:

- positive examples that match are green
- positive examples that do not match are red
- negative examples that do not match are green
- negative examples that match are red

Then the presenter reports correctness:

```text
TaskDescription 1/12:
positive: xyz
negative: abxyz, XYZ, x, xy

Which RegExp accepts all positive and rejects all negative examples?
/^xyz$/

That is correct.
Press Enter to continue.
```

```text
TaskDescription 1/12:
positive: xyz
negative: abxyz, XYZ, x, xy

Which RegExp accepts all positive and rejects all negative examples?
/xyz$/

That is not correct. The correct answer is /^xyz$/.
Press Enter to see the introductions again.
```

For `Writing`, `wasConfusedWith` is not tracked.

## Introductions

Introduction task descriptions show expression, description and explanation, and can be acknowledged with **Enter**. They are always counted as correct and never produce `wasConfusedWith`.

## Repetition and lifecycle

Like every `TaskPresenter`, wrong normal task descriptions are repeated in repetition runs until all tasks of a run are correct. Repetition runs are not recorded in `onAnswered` and do not affect the summary. At the end, the presenter prints the summary and calls `onFinished`.
