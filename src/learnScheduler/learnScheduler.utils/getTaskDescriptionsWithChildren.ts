import { TaskDescription } from '../../model';
import { TaskDescriptionWithChildren } from '../learnScheduler.model';

export const getTaskDescriptionsWithChildren = <TD extends TaskDescription>(
  taskDescriptions: TD[],
): Record<string, TaskDescriptionWithChildren<TD>> => {
  const taskDescriptionWithChildren = Object.fromEntries(
    taskDescriptions.map((description) => [
      description.id,
      {
        ...description,
        children: [],
        ancestors: [],
      } as TaskDescriptionWithChildren<TD>,
    ]),
  );

  const getAncestors = (id: string): string[] => [
    ...(taskDescriptionWithChildren[id].parents ?? []),
    ...(taskDescriptionWithChildren[id].parents ?? []).flatMap((parentId) =>
      getAncestors(parentId),
    ),
  ];

  Object.values(taskDescriptionWithChildren).forEach((description) => {
    description.parents?.forEach((parentId) =>
      taskDescriptionWithChildren[parentId]?.children.push(description.id),
    );
    description.ancestors = getAncestors(description.id);
  });

  return taskDescriptionWithChildren;
};
