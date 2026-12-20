import { Development } from '../../../development/development';
import { DevelopmentActions } from '../../../development/development.actions';
import { millisecondsPerDay } from '../../../utils.constants';
import { developmentHandleAnswer } from './console.developmentHandleAnswer';

describe('developmentHandleAnswer', () => {
  const shiftAllTimestampsBack = vi.fn();
  const actions = new DevelopmentActions(
    {
      shiftAllTimestampsBack,
      insertResult: vi.fn(),
      changeResultCorrectness: vi.fn(),
      deleteResult: vi.fn(),
      changeResultTimestamp: vi.fn(),
    } satisfies Development,
    vi.fn(),
  );
  const readlineAnswering = (answer: string) => ({
    question: vi.fn(async () => answer),
  });

  beforeEach(() => {
    shiftAllTimestampsBack.mockClear();
    vi.spyOn(console, 'clear').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('opens the shift view for the answer dt', async () => {
    const readline = readlineAnswering('1d');
    expect(await developmentHandleAnswer(' dt ', readline, actions)).toBe(true);
    expect(shiftAllTimestampsBack).toHaveBeenCalledOnce();
    expect(shiftAllTimestampsBack).toHaveBeenCalledWith(millisecondsPerDay);
  });

  it('sets all timestamps back right away for the answer dg1d', async () => {
    const readline = readlineAnswering('9d');
    expect(await developmentHandleAnswer('dg1d', readline, actions)).toBe(true);
    expect(shiftAllTimestampsBack).toHaveBeenCalledWith(millisecondsPerDay);
    expect(readline.question).not.toHaveBeenCalled();
  });

  it('sets all timestamps forward for the answer dg-1d', async () => {
    const readline = readlineAnswering('9d');
    expect(await developmentHandleAnswer('dg-1d', readline, actions)).toBe(
      true,
    );
    expect(shiftAllTimestampsBack).toHaveBeenCalledWith(-millisecondsPerDay);
    expect(readline.question).not.toHaveBeenCalled();
  });

  it('ignores every other answer', async () => {
    const readline = readlineAnswering('1d');
    expect(await developmentHandleAnswer('5', readline, actions)).toBe(false);
    expect(await developmentHandleAnswer('dc', readline, actions)).toBe(false);
    expect(readline.question).not.toHaveBeenCalled();
  });

  it('has no effect without development actions', async () => {
    const readline = readlineAnswering('1d');
    expect(await developmentHandleAnswer('dt', readline)).toBe(false);
    expect(readline.question).not.toHaveBeenCalled();
  });
});
