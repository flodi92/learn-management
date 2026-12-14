import { TaskDescription } from '../../model';
import { TaskDescriptionWithChildren } from '../learnScheduler.model';

export const getTaskDescriptionsWithChildren = (
  taskDescriptionsMap: Record<string, TaskDescription>,
): Record<string, TaskDescriptionWithChildren> => {
  const taskDescriptionWithChildren = Object.fromEntries(
    Object.entries(taskDescriptionsMap).map(([id, description]) => [
      id,
      { ...description, children: [] } as TaskDescriptionWithChildren,
    ]),
  );

  Object.values(taskDescriptionWithChildren).forEach((description) => {
    description.parents?.forEach((parentId) =>
      taskDescriptionWithChildren[parentId]?.children.push(description.id),
    );
  });
  return taskDescriptionWithChildren;
};
