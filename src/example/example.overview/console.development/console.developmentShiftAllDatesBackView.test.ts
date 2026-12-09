import {
  millisecondsPerDay,
  millisecondsPerHour,
  millisecondsPerMinute,
} from '../../../utils.constants';
import { Development } from '../../../development/development';
import { DevelopmentActions } from '../../../development/development.actions';
import { developmentShiftAllDatesBackView } from './console.developmentShiftAllDatesBackView';

const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*m/g, '');

describe('developmentShiftAllDatesBackView', () => {
  let output: string[];
  let shiftAllTimestampsBack: ReturnType<typeof vi.fn>;
  let actions: DevelopmentActions;

  const readlineAnswering = (...answers: string[]) => ({
    question: vi.fn(async (query: string) => {
      output.push(query);
      return answers.shift() ?? '';
    }),
  });

  beforeEach(() => {
    output = [];
    shiftAllTimestampsBack = vi.fn();
    const development: Development = {
      shiftAllTimestampsBack,
      insertResult: vi.fn(),
      changeResultCorrectness: vi.fn(),
      deleteResult: vi.fn(),
      changeResultTimestamp: vi.fn(),
    };
    actions = new DevelopmentActions(development, vi.fn());
    vi.spyOn(console, 'clear').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation((line = '') => {
      output.push(String(line));
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('asks how far to set all timestamps back and explains the accepted format before the input', async () => {
    await developmentShiftAllDatesBackView(readlineAnswering('3d'), actions);
    expect(output.map(stripAnsi)).toEqual([
      'Data manipulation! How much time do you want to set all timestamps back?',
      expect.stringMatching(/3d.*5h.*6m/),
      '> ',
    ]);
    expect(shiftAllTimestampsBack).toHaveBeenCalledWith(3 * millisecondsPerDay);
  });

  it('shifts by hours and minutes', async () => {
    await developmentShiftAllDatesBackView(readlineAnswering('12h'), actions);
    await developmentShiftAllDatesBackView(readlineAnswering('36m'), actions);
    expect(shiftAllTimestampsBack).toHaveBeenNthCalledWith(
      1,
      12 * millisecondsPerHour,
    );
    expect(shiftAllTimestampsBack).toHaveBeenNthCalledWith(
      2,
      36 * millisecondsPerMinute,
    );
  });

  it('asks again after an invalid input', async () => {
    await developmentShiftAllDatesBackView(
      readlineAnswering('soon', '2d'),
      actions,
    );
    expect(output).toContain('Invalid timespan.');
    expect(shiftAllTimestampsBack).toHaveBeenCalledOnce();
    expect(shiftAllTimestampsBack).toHaveBeenCalledWith(2 * millisecondsPerDay);
  });

  it('cancels on an empty input', async () => {
    await developmentShiftAllDatesBackView(readlineAnswering(''), actions);
    expect(shiftAllTimestampsBack).not.toHaveBeenCalled();
  });
});
