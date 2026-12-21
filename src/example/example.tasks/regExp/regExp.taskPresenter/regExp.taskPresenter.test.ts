import chalk from 'chalk';
import { Result } from '../../../../model';
import {
  RegExpIntroductionTaskDescription,
  RegExpNormalTaskDescription,
} from '../regExp.tasks/regExp.model';
import { RegExpTaskPresenter } from './regExp.taskPresenter';

const createIntroduction = (
  id: string,
  subjects: string[] = [],
): RegExpIntroductionTaskDescription => ({
  id,
  isIntroduction: true,
  expression: id,
  description: `description of ${id}`,
  explanation: `examples of ${id}`,
  subjects,
});

const normal: RegExpNormalTaskDescription = {
  id: String(/^x$/),
  expression: /^x$/,
  positiveExamples: ['x'],
  negativeExamples: ['y'],
  variants: [],
  isIntroduction: false,
  parents: [],
  confusedWith: [],
  equalTo: [],
  subjects: [],
  categories: [],
  relevance: 1,
  complexity: 1,
};

describe('RegExpTaskPresenter', () => {
  const pressKey = (name: string, str = '') =>
    process.stdin.emit('keypress', str, { name });

  let output: string[];

  beforeEach(() => {
    output = [];
    vi.spyOn(console, 'clear').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation((message = '') => {
      output.push(String(message));
    });
  });

  afterEach(() => {
    process.stdin.removeAllListeners('keypress');
    process.stdin.pause();
    vi.restoreAllMocks();
  });

  describe('introduction task descriptions', () => {
    it('displays id, hint, description and examples', () => {
      const introductions = [createIntroduction('a'), createIntroduction('b')];
      const presenter = new RegExpTaskPresenter(introductions);

      presenter.start(introductions);

      expect(output).toEqual([
        chalk.bold('TaskDescription 1/2: ') + chalk.cyan('a'),
        chalk.dim('Press enter once you have understood to continue.'),
        '',
        'description of a',
        '',
        'examples of a',
      ]);

      output.length = 0;
      pressKey('return');

      expect(output).toEqual([
        chalk.bold('TaskDescription 2/2: ') + chalk.cyan('b'),
        chalk.dim('Press enter once you have understood to continue.'),
        '',
        'description of b',
        '',
        'examples of b',
      ]);
    });

    it('reports a correct answer without confusions on enter and finishes after the last one', () => {
      const introductions = [createIntroduction('a'), createIntroduction('b')];
      const presenter = new RegExpTaskPresenter(introductions);
      const results: Result[] = [];
      presenter.onAnswered = (result) => results.push(result);
      const onFinished = vi.fn();
      presenter.onFinished = onFinished;

      presenter.start(introductions);
      pressKey('x', 'x');
      expect(results).toEqual([]);

      pressKey('return');
      expect(results).toEqual([{ id: 'a', correctness: 1 }]);
      expect(onFinished).not.toHaveBeenCalled();

      pressKey('return');
      expect(results).toEqual([
        { id: 'a', correctness: 1 },
        { id: 'b', correctness: 1 },
      ]);
      expect(onFinished).toHaveBeenCalledOnce();
      expect(output).toContain(chalk.green('Correct: 2'));
      expect(output).toContain(chalk.red('Incorrect: 0'));
    });
  });

  it('presents introduction and normal task descriptions in the given order', () => {
    const introduction = createIntroduction('a');
    const presenter = new RegExpTaskPresenter([introduction, normal]);
    const results: Result[] = [];
    presenter.onAnswered = (result) => results.push(result);

    presenter.start([introduction, normal]);
    output.length = 0;
    pressKey('return');

    expect(results).toEqual([{ id: 'a', correctness: 1 }]);
    expect(output[0]).toBe(
      chalk.bold('TaskDescription 2/2: ') + chalk.cyan('/^x$/'),
    );

    output.length = 0;
    pressKey('return');

    expect(output).toEqual([
      'Please first classify all examples as positive or negative',
    ]);
    expect(results).toEqual([{ id: 'a', correctness: 1 }]);
  });

  it('shows matching introductions after an incorrect answer before continuing', () => {
    const introduction = createIntroduction('subject_a', ['subject_a']);
    const firstNormal = {
      ...normal,
      id: String(/^x$/),
      expression: /^x$/,
      positiveExamples: ['x'],
      negativeExamples: ['y'],
      subjects: ['subject_a'],
    };
    const secondNormal = {
      ...normal,
      id: String(/^z$/),
      expression: /^z$/,
      positiveExamples: ['z'],
      negativeExamples: ['x'],
    };

    const presenter = new RegExpTaskPresenter([
      introduction,
      firstNormal,
      secondNormal,
    ]);

    presenter.start([firstNormal, secondNormal]);

    output.length = 0;
    pressKey('p', 'p');
    pressKey('p', 'p');

    output.length = 0;
    pressKey('return');

    expect(output).toContain(chalk.red('Some answers were wrong.'));
    expect(output).toContain(
      chalk.dim('Press Enter to see the introductions again.'),
    );

    output.length = 0;
    pressKey('return');

    expect(output).toContain(
      chalk.bold('TaskDescription 1/2: ') + chalk.cyan('/^x$/'),
    );
    expect(output).toContain(
      chalk.bold('TaskDescription 1/2: ') + chalk.cyan('subject_a'),
    );
    expect(output).toContain(
      chalk.dim('Press enter once you have understood to continue.'),
    );
    expect(output).toContain('description of subject_a');
    expect(output).toContain('examples of subject_a');
    expect(output.at(-1)).toBe(chalk.dim('Press Enter to continue.'));

    output.length = 0;
    pressKey('return');

    expect(output[0]).toBe(
      chalk.bold('TaskDescription 2/2: ') + chalk.cyan('/^z$/'),
    );
  });
});
