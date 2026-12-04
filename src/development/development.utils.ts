import { developmentTimespanUnitMilliseconds } from './development.constants';

export const developmentParseTimespan = (text: string) => {
  const match = /^(\d+)([a-z])$/.exec(text.trim().toLowerCase());
  if (!match) return undefined;

  const unitMilliseconds = developmentTimespanUnitMilliseconds[match[2]];
  return unitMilliseconds === undefined
    ? undefined
    : Number(match[1]) * unitMilliseconds;
};

export const developmentParseCorrectness = (text: string) => {
  const match = /^(\d+)%$/.exec(text.trim());
  const percent = match ? Number(match[1]) : undefined;
  return percent !== undefined && percent <= 100 ? percent / 100 : undefined;
};
