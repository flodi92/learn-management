export const convertToMap = <T extends { id: string | number }>(arr: T[]) =>
  Object.fromEntries(
    arr.map((element) => [element.id, element] as [T['id'], T]),
  );
