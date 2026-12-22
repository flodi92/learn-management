## Definition

`RegExpTaskPresenter` guides the user through `RegExpTaskDescription` items in the console. A task description is either an introduction (`isIntroduction: true`) or a normal task description (`isIntroduction: false`). Normal task descriptions support two examination modes defined by `scale` (`RegExpScale.Selection` and `RegExpScale.Writing`).

## Normal task descriptions: `Selection`

In `Selection` mode, behavior is unchanged: the presenter shows the task's regular expression in the header, then shows a shuffled subset of positive and negative examples (with at least one of each kind when available, limited by `maximumNumberOfShownExamples`). The user classifies each shown example as positive or negative with **↑/↓**, **←/→**, or **p/n**; pressing **Enter** checks the answers.

After checking, correctly classified examples are green, incorrectly classified examples are red. The presenter reports whether all answers are correct and, on incorrect answers, calculates `wasConfusedWith` from `confusedWith` via `determineConfusions` / `getConfusionMessage`.

## Normal task descriptions: `Writing`

In `Writing` mode, the presenter does not show the task expression in the header. Instead, it asks for a regular expression and shows **all** positive and **all** negative examples:

```text
TaskDescription 1/12:
Which RegExp accepts all positive and rejects all negative examples?

positive: xyz
negative: abxyz, XYZ, x, xy

//
```

The user types a regular expression between prefilled starting and ending `/`. In writing mode, **←/→** moves the input cursor within the pattern, **Backspace/Delete** remove characters around that cursor, and typing inserts at the cursor position. Press **Enter** to check; the entered expression is applied to every example. The examples are not listed a second time. Instead, they are colored within the `positive:` and `negative:` lines:

- positive examples that match are green (true positive)
- positive examples that do not match are red (false negative)
- negative examples that do not match are green (true negative)
- negative examples that match are red (false positive)

The comma following an example has the same color as that example. Placeholders such as `<empty string>` take this color too. All other colors are unaffected.

Then the presenter reports correctness and, if a confusion is detected, lists the differing examples (see below):

```text
TaskDescription 1/12:
Which RegExp accepts all positive and rejects all negative examples?

positive: xyz
negative: abxyz, XYZ, x, xy

/^xyz$/

That is correct.
Press Enter to continue.
```

```text
TaskDescription 1/12:
Which RegExp accepts all positive and rejects all negative examples?

positive: xyz
negative: abxyz, XYZ, x, xy

/xyz$/

That is not correct. The correct answer is /^xyz$/.
Press Enter to see the introductions again.
```

### Confusions

A confusion is detected when the entered regular expression is equal to one of the ids in `confusedWith` of the current task description (an id is the expression as string, e.g. `/xyz$/`, so flags must match too). Its id is reported as `wasConfusedWith`.

Every example of the current task description that the entered expression classifies differently, i.e. every example shown in red, is listed with one message each, in the same format as in `Selection` mode (`determineWritingConfusions` / `getConfusionMessage`):

```text
TaskDescription 1/12:
Which RegExp accepts all positive and rejects all negative examples?

positive: 1
negative: x, <empty string>

/^\D$/

That is not correct. The correct answer is /^\d$/.
1 is positive for /^\d$/ but negative for /^\D$/
x is negative for /^\d$/ but positive for /^\D$/
Press Enter to continue.
```

## Introductions

Introduction task descriptions show expression, description and explanation, and can be acknowledged with **Enter**. They are always counted as correct and never produce `wasConfusedWith`.

## Repetition and lifecycle

Like every `TaskPresenter`, wrong normal task descriptions are repeated in repetition runs until all tasks of a run are correct. Repetition runs are not recorded in `onAnswered` and do not affect the summary. At the end, the presenter prints the summary and calls `onFinished`.
