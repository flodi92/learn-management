import chalk from 'chalk';
import { uniq } from 'lodash';
import readline from 'node:readline';
import { stripVTControlCharacters } from 'node:util';
import { TaskPresenter } from '../../../../userInterface/taskPresenter';
import {
  RegExpIntroductionTaskDescription,
  RegExpNormalTaskDescription,
  RegExpScale,
  RegExpTaskDescription,
} from '../regExp.tasks/regExp.model';
import { Confusion, Example } from './regExp.taskPresenter.model';
import {
  buildAllExamples,
  buildExamples,
  determineConfusions,
  determineWritingConfusions,
  getConfusionMessage,
  isAnsweredCorrectly,
} from './regExp.taskPresenter.utils';

export class RegExpTaskPresenter extends TaskPresenter<RegExpTaskDescription> {
  private examples: Example[] = [];
  private confusions: Confusion[] = [];
  private cursor = 0;
  private checked = false;
  private showingIntroductionsOfCurrentTaskDescription = false;
  private providedRegExpInput = '';
  private writingInputCursor = 0;
  private writingInputError: string | undefined;

  start(taskDescriptions: RegExpTaskDescription[]) {
    super.start(taskDescriptions);
    if (taskDescriptions.length === 0) {
      return;
    }
    this.listen();
  }

  protected loadTaskDescription() {
    const taskDescription = this.currentTaskDescription;
    this.examples = taskDescription.isIntroduction
      ? []
      : taskDescription.scale === RegExpScale.Selection
        ? buildExamples(taskDescription)
        : buildAllExamples(taskDescription);
    this.confusions = [];
    this.cursor = 0;
    this.checked = false;
    this.showingIntroductionsOfCurrentTaskDescription = false;
    this.providedRegExpInput = '';
    this.writingInputCursor = 0;
    this.writingInputError = undefined;
  }

  protected render() {
    this.clear();
    const taskDescription = this.currentTaskDescription;
    if (taskDescription.isIntroduction) {
      this.renderIntroduction(taskDescription);
    } else {
      this.renderNormal(taskDescription);
    }
  }

  private renderHeader(title?: string) {
    const prefix = `${this.isRepeating ? 'TaskDescription repeating' : 'TaskDescription'} ${this.currentTaskDescriptionIndex + 1}/${this.presentedTaskDescriptions.length}:`;

    if (title === undefined || title.length === 0) {
      console.log(chalk.bold(prefix));
      return;
    }

    console.log(chalk.bold(`${prefix} `) + chalk.cyan(title));
  }

  private renderIntroduction(
    taskDescription: RegExpIntroductionTaskDescription,
  ) {
    this.renderHeader(taskDescription.expression);
    console.log(chalk.dim('Press enter once you have understood to continue.'));
    console.log();
    console.log(taskDescription.description);
    console.log();
    console.log(taskDescription.explanation);
  }

  private renderNormal(taskDescription: RegExpNormalTaskDescription) {
    if (taskDescription.scale === RegExpScale.Writing) {
      this.renderWriting(taskDescription);
      return;
    }
    this.renderSelection(taskDescription);
  }

  private renderSelection(taskDescription: RegExpNormalTaskDescription) {
    this.renderHeader(taskDescription.expression.toString());
    console.log(
      chalk.dim(
        'Use ↑/↓ to move, ←/→ to set positive/negative, then Enter to check.',
      ),
    );
    console.log();

    this.examples.forEach((example, idx) => {
      const pointer =
        !this.checked && idx === this.cursor ? chalk.yellow('> ') : '  ';
      const label = example.answer ? ` (${example.answer})` : '';
      const line = `${pointer}${example.alternative}${label}`;

      console.log(
        this.checked
          ? isAnsweredCorrectly(example)
            ? chalk.green(line)
            : chalk.red(line)
          : line,
      );
    });

    console.log();
    if (this.checked) {
      const allCorrect = this.examples.every(isAnsweredCorrectly);
      const introductions = this.currentTaskDescriptionIntroductions;
      console.log(
        allCorrect
          ? chalk.green('All correct.')
          : chalk.red('Some answers were wrong.'),
      );
      this.renderConfusions(taskDescription);

      if (
        !allCorrect &&
        introductions.length > 0 &&
        !this.showingIntroductionsOfCurrentTaskDescription
      ) {
        console.log(chalk.dim('Press Enter to see the introductions again.'));
        return;
      }

      if (this.showingIntroductionsOfCurrentTaskDescription) {
        introductions.forEach((introduction) => {
          console.log();
          this.renderIntroduction(introduction);
        });
      }

      console.log(chalk.dim('Press Enter to continue.'));
    }
  }

  private renderConfusions(taskDescription: RegExpNormalTaskDescription) {
    this.confusions.forEach((confusion) =>
      console.log(
        chalk.yellow(getConfusionMessage(taskDescription, confusion)),
      ),
    );
  }

  private renderWriting(taskDescription: RegExpNormalTaskDescription) {
    this.renderHeader();

    console.log(
      chalk.gray.italic(
        'Which RegExp accepts all positive and rejects all negative examples?',
      ),
    );
    console.log();
    console.log(`positive: ${this.formatWritingExamples(true)}`);
    console.log(`negative: ${this.formatWritingExamples(false)}`);
    console.log();

    const providedRegExpDisplay = `/${this.providedRegExpInput}/`;

    if (
      !this.checked &&
      this.writingInputError === undefined &&
      process.stdout.isTTY
    ) {
      process.stdout.write(chalk.cyan(providedRegExpDisplay));
      const displayedCursorPosition = 1 + this.writingInputCursor;
      const leftSteps = providedRegExpDisplay.length - displayedCursorPosition;
      readline.moveCursor(process.stdout, -leftSteps, 0);
    } else {
      console.log(chalk.cyan(providedRegExpDisplay));
    }

    if (this.writingInputError !== undefined) {
      console.log(chalk.red(this.writingInputError));
    }

    if (this.checked) {
      const allCorrect = this.examples.every(isAnsweredCorrectly);
      const introductions = this.currentTaskDescriptionIntroductions;

      console.log();
      console.log(
        allCorrect
          ? chalk.green('That is correct.')
          : chalk.red(
              `That is not correct. The correct answer is ${taskDescription.expression}.`,
            ),
      );
      this.renderConfusions(taskDescription);

      if (
        !allCorrect &&
        introductions.length > 0 &&
        !this.showingIntroductionsOfCurrentTaskDescription
      ) {
        console.log(chalk.dim('Press Enter to see the introductions again.'));
        return;
      }

      if (this.showingIntroductionsOfCurrentTaskDescription) {
        introductions.forEach((introduction) => {
          console.log();
          this.renderIntroduction(introduction);
        });
      }

      console.log(chalk.dim('Press Enter to continue.'));
    }
  }

  private formatWritingExamples(isPositive: boolean) {
    return this.examples
      .filter((example) => example.isPositive === isPositive)
      .map((example, idx, examples) => {
        const separator = idx < examples.length - 1 ? ',' : '';
        const text = `${example.alternative}${separator}`;
        if (!this.checked) {
          return text;
        }
        const color = isAnsweredCorrectly(example) ? chalk.green : chalk.red;
        // Placeholders such as <empty string> would otherwise hide the result.
        return color(stripVTControlCharacters(text));
      })
      .join(' ');
  }

  private get currentTaskDescriptionIntroductions() {
    return this.introductionsOfCurrentTaskDescription.filter(
      (taskDescription): taskDescription is RegExpIntroductionTaskDescription =>
        taskDescription.isIntroduction === true,
    );
  }

  private get isCurrentTaskDescriptionInWritingScale() {
    const taskDescription = this.currentTaskDescription;
    return (
      !taskDescription.isIntroduction &&
      taskDescription.scale === RegExpScale.Writing
    );
  }

  private listen() {
    readline.emitKeypressEvents(process.stdin);
    if (process.stdin.isTTY) process.stdin.setRawMode(true);
    process.stdin.on('keypress', this.keypressHandler);
    process.stdin.resume();
  }

  private keypressHandler = (str: string, key: readline.Key) =>
    this.onKeypress(str, key);

  private stopListening() {
    process.stdin.off('keypress', this.keypressHandler);
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
    process.stdin.pause();
  }

  private onKeypress(str: string, key: readline.Key) {
    if (key.ctrl && key.name === 'c') {
      this.exit();
      return;
    }

    if (this.currentTaskDescription.isIntroduction) {
      if (key.name === 'return') {
        this.updateSummary();
        this.nextTaskDescription();
      }
      return;
    }

    if (this.isCurrentTaskDescriptionInWritingScale) {
      this.onWritingScaleKeypress(str, key);
      return;
    }

    if (!this.checked && (str === 'p' || str === 'n')) {
      this.examples[this.cursor].answer = str === 'p' ? 'positive' : 'negative';
      this.cursor = (this.cursor + 1) % this.examples.length;
      this.render();
      return;
    }

    if (!this.checked && (key.name === 'up' || key.name === 'down')) {
      const delta = key.name === 'up' ? -1 : 1;
      this.cursor =
        (this.cursor + delta + this.examples.length) % this.examples.length;
      this.render();
      return;
    }

    if (!this.checked && (key.name === 'left' || key.name === 'right')) {
      const current = this.examples[this.cursor].answer;
      const first = key.name === 'left' ? 'positive' : 'negative';
      const second = key.name === 'left' ? 'negative' : 'positive';
      this.examples[this.cursor].answer =
        current === undefined ? first : current === first ? second : first;
      this.render();
      return;
    }

    if (key.name === 'return') {
      if (!this.checked) {
        const allExamplesClassified = this.examples.every(
          (example) => example.answer !== undefined,
        );
        if (!allExamplesClassified) {
          console.log(
            'Please first classify all examples as positive or negative',
          );
          return;
        }
        this.checked = true;
        this.confusions = determineConfusions({
          taskDescription: this.currentTaskDescription,
          examples: this.examples,
          allTaskDescriptions: this.allTaskDescriptions,
        });
        this.render();
        this.updateSummary();
      } else {
        this.showIntroductionsAgainOrContinue();
        return;
      }
    }
  }

  private onWritingScaleKeypress(str: string, key: readline.Key) {
    if (!this.checked && key.name === 'left') {
      this.writingInputCursor = Math.max(0, this.writingInputCursor - 1);
      this.render();
      return;
    }

    if (!this.checked && key.name === 'right') {
      this.writingInputCursor = Math.min(
        this.providedRegExpInput.length,
        this.writingInputCursor + 1,
      );
      this.render();
      return;
    }

    if (!this.checked && key.name === 'backspace') {
      if (this.writingInputCursor > 0) {
        this.providedRegExpInput =
          this.providedRegExpInput.slice(0, this.writingInputCursor - 1) +
          this.providedRegExpInput.slice(this.writingInputCursor);
        this.writingInputCursor -= 1;
      }
      this.writingInputError = undefined;
      this.render();
      return;
    }

    if (!this.checked && key.name === 'delete') {
      if (this.writingInputCursor < this.providedRegExpInput.length) {
        this.providedRegExpInput =
          this.providedRegExpInput.slice(0, this.writingInputCursor) +
          this.providedRegExpInput.slice(this.writingInputCursor + 1);
      }
      this.writingInputError = undefined;
      this.render();
      return;
    }

    if (key.name === 'return') {
      if (!this.checked) {
        const providedRegExp = this.parseRegExp(this.providedRegExpInput);
        if (providedRegExp === undefined) {
          this.writingInputError =
            'Please provide a valid regular expression before checking.';
          this.render();
          return;
        }

        this.checked = true;
        this.applyProvidedRegExp(providedRegExp);
        this.confusions = determineWritingConfusions({
          taskDescription: this
            .currentTaskDescription as RegExpNormalTaskDescription,
          examples: this.examples,
          allTaskDescriptions: this.allTaskDescriptions,
          providedRegExp,
        });
        this.render();
        this.updateSummary();
      } else {
        this.showIntroductionsAgainOrContinue();
      }
      return;
    }

    if (
      !this.checked &&
      !key.ctrl &&
      !key.meta &&
      typeof str === 'string' &&
      str.length > 0
    ) {
      this.providedRegExpInput =
        this.providedRegExpInput.slice(0, this.writingInputCursor) +
        str +
        this.providedRegExpInput.slice(this.writingInputCursor);
      this.writingInputCursor += str.length;
      this.writingInputError = undefined;
      this.render();
    }
  }

  private parseRegExp(input: string): RegExp | undefined {
    const trimmed = input.trim();

    if (trimmed.length === 0) {
      return undefined;
    }

    const regExpLiteral = trimmed.match(/^\/(.*)\/([a-z]*)$/i);

    try {
      if (regExpLiteral !== null) {
        const [, expression, flags] = regExpLiteral;
        return new RegExp(expression, flags);
      }

      return new RegExp(trimmed);
    } catch {
      return undefined;
    }
  }

  private applyProvidedRegExp(providedRegExp: RegExp) {
    this.examples.forEach((example) => {
      providedRegExp.lastIndex = 0;
      example.answer = providedRegExp.test(example.text)
        ? 'positive'
        : 'negative';
    });
  }

  private showIntroductionsAgainOrContinue() {
    if (
      !this.showingIntroductionsOfCurrentTaskDescription &&
      this.currentTaskDescriptionIntroductions.length > 0
    ) {
      this.showingIntroductionsOfCurrentTaskDescription = true;
      this.render();
      return;
    }

    this.nextTaskDescription();
  }

  protected isCurrentTaskDescriptionAnsweredCorrectly() {
    if (this.currentTaskDescription.isIntroduction) {
      return true;
    }

    return this.examples.every(isAnsweredCorrectly);
  }

  protected currentTaskDescriptionWasConfusedWith() {
    return uniq(
      this.confusions.map(
        ({ linkedTaskDescription }) => linkedTaskDescription.id,
      ),
    );
  }

  private clear() {
    process.stdout.write('\x1Bc');
  }

  protected finish() {
    this.clear();
    console.log(chalk.bold('Summary'));
    console.log(chalk.green(`Correct: ${this.summary.correct}`));
    console.log(chalk.red(`Incorrect: ${this.summary.incorrect}`));
    this.stopListening();
    this.onFinished?.();
  }

  private exit() {
    if (process.stdin.isTTY) process.stdin.setRawMode(false);
    process.stdin.pause();
    process.exit(0);
  }
}
