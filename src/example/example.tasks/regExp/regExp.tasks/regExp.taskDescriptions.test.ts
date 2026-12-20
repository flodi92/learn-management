import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  initialTaskDescriptions,
  taskDescriptions,
} from './regExp.taskDescriptions';

const snapshotPath = fileURLToPath(
  new URL('./regExp.taskDescriptions.snapshot.json', import.meta.url),
);

const serializeTaskDescriptions = () =>
  taskDescriptions.map((taskDescription) =>
    taskDescription.isIntroduction
      ? taskDescription
      : (() => {
          const { variants, ...taskDescriptionWithoutVariants } =
            taskDescription;

          void variants;

          return {
            ...taskDescriptionWithoutVariants,
            expression: String(taskDescription.expression),
          };
        })(),
  );

describe('initialTaskDescriptions', () => {
  describe('check expressions', () => {
    it('has a unique expression for every task description', () => {
      const expressions = initialTaskDescriptions.map(({ expression }) =>
        String(expression),
      );
      const duplicateExpressions = [
        ...new Set(
          expressions.filter(
            (expression, index) => expressions.indexOf(expression) !== index,
          ),
        ),
      ];
      expect(
        duplicateExpressions,
        'expressions should be the expression of exactly one task description',
      ).toEqual([]);
    });
  });

  describe('check examples', () => {
    describe.each(initialTaskDescriptions)(
      '$expression',
      ({ expression, positiveExamples = [], negativeExamples = [] }) => {
        it('matches all positive examples', () => {
          const unmatchedExamples = positiveExamples.filter(
            (example) => !new RegExp(expression).test(example),
          );
          expect(
            unmatchedExamples,
            `${expression} should match all positive examples`,
          ).toEqual([]);
        });

        it('does not match any negative example', () => {
          const matchedExamples = negativeExamples.filter((example) =>
            new RegExp(expression).test(example),
          );
          expect(
            matchedExamples,
            `${expression} should not match any negative example`,
          ).toEqual([]);
        });

        it('has at least one positive example', () => {
          expect(
            positiveExamples.length,
            `${expression} should have at least one positive example`,
          ).toBeGreaterThanOrEqual(1);
        });

        it('has at least one negative example', () => {
          expect(
            negativeExamples.length,
            `${expression} should have at least one negative example`,
          ).toBeGreaterThanOrEqual(1);
        });

        it('has at least four examples in total', () => {
          expect(
            positiveExamples.length + negativeExamples.length,
            `${expression} should have at least four positive and negative examples in total`,
          ).toBeGreaterThanOrEqual(4);
        });
      },
    );
  });

  describe('check confusedWith attribute', () => {
    it('is used by at least 75% of the task descriptions', () => {
      const numberOfTaskDescriptionsWithConfusedWith =
        initialTaskDescriptions.filter(
          ({ confusedWith = [] }) => confusedWith.length > 0,
        ).length;
      expect(
        numberOfTaskDescriptionsWithConfusedWith /
          initialTaskDescriptions.length,
        `at least 75% of the task descriptions should use confusedWith, but only ${numberOfTaskDescriptionsWithConfusedWith} of ${initialTaskDescriptions.length} do`,
      ).toBeGreaterThanOrEqual(0.75);
    });

    describe.each(initialTaskDescriptions)('$expression', (task) => {
      it('only contains expressions of other task descriptions', () => {
        const otherExpressions = initialTaskDescriptions
          .filter((otherTask) => otherTask !== task)
          .map(({ expression }) => String(expression));
        const unknownExpressions = (task.confusedWith ?? []).filter(
          (confusedExpression) =>
            !otherExpressions.includes(String(confusedExpression)),
        );
        expect(
          unknownExpressions,
          `${task.expression} is confused with expressions that do not exist as expression of another task description`,
        ).toEqual([]);
      });

      it('is listed in confusedWith of every task description it is confused with', () => {
        const confusedExpressions = (task.confusedWith ?? []).map(String);
        const tasksNotConfusedBack = initialTaskDescriptions
          .filter(
            (otherTask) =>
              otherTask !== task &&
              confusedExpressions.includes(String(otherTask.expression)),
          )
          .filter(
            (otherTask) =>
              !(otherTask.confusedWith ?? []).some(
                (expression) => String(expression) === String(task.expression),
              ),
          );
        expect(
          tasksNotConfusedBack.map(({ expression }) => expression),
          `${task.expression} is confused with these expressions, but they are not confused with it`,
        ).toEqual([]);
      });

      it('has an example that distinguishes it from every task description it is confused with', () => {
        const { positiveExamples = [], negativeExamples = [] } = task;
        const confusedExpressions = (task.confusedWith ?? []).map(String);
        const indistinguishableTasks = initialTaskDescriptions
          .filter(
            (otherTask) =>
              otherTask !== task &&
              confusedExpressions.includes(String(otherTask.expression)),
          )
          .filter(
            ({
              positiveExamples: otherPositiveExamples = [],
              negativeExamples: otherNegativeExamples = [],
            }) =>
              !positiveExamples.some((example) =>
                otherNegativeExamples.includes(example),
              ) &&
              !negativeExamples.some((example) =>
                otherPositiveExamples.includes(example),
              ),
          );
        expect(
          indistinguishableTasks.map(({ expression }) => expression),
          `${task.expression} has no positive example that is negative in, and no negative example that is positive in, these confused expressions`,
        ).toEqual([]);
      });
    });
  });

  describe('check equalTo attribute', () => {
    const getExamplesKey = (examples: string[] = []) =>
      JSON.stringify([...new Set(examples)].sort());

    describe.each(
      initialTaskDescriptions.filter(
        (initialTaskDescriptions) => initialTaskDescriptions.equalTo,
      ),
    )('$expression', (task) => {
      it('has the same positive and negative examples as every task description it is equal to', () => {
        const equalExpressions = (task.equalTo ?? []).map(String);
        const tasksWithOtherExamples = initialTaskDescriptions
          .filter(
            (otherTask) =>
              otherTask !== task &&
              equalExpressions.includes(String(otherTask.expression)),
          )
          .filter(
            (otherTask) =>
              getExamplesKey(otherTask.positiveExamples) !==
                getExamplesKey(task.positiveExamples) ||
              getExamplesKey(otherTask.negativeExamples) !==
                getExamplesKey(task.negativeExamples),
          );
        expect(
          tasksWithOtherExamples.map(({ expression }) => expression),
          `${task.expression} is equal to these expressions, but their positive or negative examples differ`,
        ).toEqual([]);
      });
    });
  });
});

describe('taskDescriptions snapshot', () => {
  it('matches regExp.taskDescriptions.snapshot.json', () => {
    const updateSnapshots = process.env.UPDATE_SNAPSHOTS === '1';
    const actual = serializeTaskDescriptions();
    const snapshotExists = fs.existsSync(snapshotPath);

    if (!snapshotExists || updateSnapshots) {
      fs.writeFileSync(snapshotPath, `${JSON.stringify(actual, null, 2)}\n`);
    }

    const expected = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'));
    expect(actual).toEqual(expected);
  });
});

describe.skip('check combination of subjects, relevance and complexity', () => {
  it('is unique for every task description', () => {
    const combinationsByExpression = taskDescriptions.map(
      ({ expression, subjects, relevance, complexity }) => ({
        expression: String(expression),
        combination: `${[...(subjects ?? [])].sort().join('_')}_${relevance}_${complexity}`,
      }),
    );
    const duplicates = combinationsByExpression
      .filter(
        ({ combination }, index) =>
          combinationsByExpression.findIndex(
            (other) => other.combination === combination,
          ) !== index,
      )
      .map(({ expression, combination }) => ({
        combination,
        expressions: combinationsByExpression
          .filter((other) => other.combination === combination)
          .map((other) => other.expression),
        duplicate: expression,
      }));
    expect(
      duplicates,
      'the combination of subjects, relevance and complexity should belong to exactly one task description',
    ).toEqual([]);
  });
});
