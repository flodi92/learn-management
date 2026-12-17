import { TaskDescription } from '../../model';
import { TaskDescriptionWithChildren } from '../learnScheduler.model';

export const getTaskDescriptionsWithChildren = <TD extends TaskDescription>(
  taskDescriptions: TD[],
): Record<string, TaskDescriptionWithChildren<TD>> => {
  const taskDescriptionWithChildren = Object.fromEntries(
    taskDescriptions.map((description) => [
      description.id,
      { ...description, children: [] } as TaskDescriptionWithChildren<TD>,
    ]),
  );

  Object.values(taskDescriptionWithChildren).forEach((description) => {
    description.parents?.forEach((parentId) =>
      taskDescriptionWithChildren[parentId]?.children.push(description.id),
    );
  });
  return taskDescriptionWithChildren;
};
