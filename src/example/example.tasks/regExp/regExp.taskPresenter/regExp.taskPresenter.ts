import chalk from 'chalk';
import readline from 'node:readline';
import { TaskPresenter } from '../../../../userInterface/taskPresenter';
import {
  RegExpIntroductionTaskDescription,
  RegExpNormalTaskDescription,
  RegExpTaskDescription,
} from '../regExp.tasks/regExp.model';
import { Confusion, Example } from './regExp.taskPresenter.model';
import {
  buildExamples,
  determineConfusions,
  getConfusionMessage,
  getExampleAlternative,
  isAnsweredCorrectly,
} from './regExp.taskPresenter.utils';

export class RegExpTaskPresenter extends TaskPresenter<RegExpTaskDescription> {
  private examples: Example[] = [];
  private confusions: Confusion[] = [];
  private cursor = 0;
  private checked = false;
  private showingIntroductionsOfCurrentTaskDescription = false;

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
      : buildExamples(taskDescription);
    this.confusions = [];
    this.cursor = 0;
    this.checked = false;
    this.showingIntroductionsOfCurrentTaskDescription = false;
  }

  protected render() {
    console.clear();
    const taskDescription = this.currentTaskDescription;
    if (taskDescription.isIntroduction) {
      this.renderIntroduction(taskDescription);
    } else {
      this.renderNormal(taskDescription);
    }
  }

  private renderHeader(title: string) {
    console.log(
      chalk.bold(
        `${this.isRepeating ? 'TaskDescription repeating' : 'TaskDescription'} ${this.currentTaskDescriptionIndex + 1}/${this.presentedTaskDescriptions.length}: `,
      ) + chalk.cyan(title),
    );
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
      this.confusions.forEach((confusion) =>
        console.log(
          chalk.yellow(getConfusionMessage(taskDescription, confusion)),
        ),
      );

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

  private get currentTaskDescriptionIntroductions() {
    return this.introductionsOfCurrentTaskDescription.filter(
      (
        taskDescription,
      ): taskDescription is RegExpIntroductionTaskDescription =>
        taskDescription.isIntroduction === true,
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

    if (this.currentTaskDescription.isIntroduction) {
      if (key.name === 'return') {
        this.updateSummary();
        this.nextTaskDescription();
      }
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
        if (
          !this.showingIntroductionsOfCurrentTaskDescription &&
          this.currentTaskDescriptionIntroductions.length > 0
        ) {
          this.showingIntroductionsOfCurrentTaskDescription = true;
          this.render();
          return;
        }
        this.nextTaskDescription();
        return;
      }
    }
  }

  protected isCurrentTaskDescriptionAnsweredCorrectly() {
    return (
      this.currentTaskDescription.isIntroduction ||
      this.examples.every(isAnsweredCorrectly)
    );
  }

  protected currentTaskDescriptionWasConfusedWith() {
    return this.confusions.map(
      ({ linkedTaskDescription }) => linkedTaskDescription.id,
    );
  }

  protected finish() {
    console.clear();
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
