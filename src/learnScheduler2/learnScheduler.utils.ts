import { TaskDescriptionWithStatistics } from './learnScheduler.model';

export const move = (
  from: TaskDescriptionWithStatistics[],
  to: TaskDescriptionWithStatistics[],
  id: string,
) =>
  [
    from.filter((description) => description.id !== id),
    [...to, from.find((description) => description.id === id)],
  ] as [TaskDescriptionWithStatistics[], TaskDescriptionWithStatistics[]];
export const convertToMap = <T extends { id: string | number }>(arr: T[]) =>
  Object.fromEntries(
    arr.map((element) => [element.id, element] as [T['id'], T]),
  );
