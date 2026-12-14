import { flatten, uniq } from 'lodash';
import { TaskDescriptionWithChildren } from '../learnScheduler.model';

export const getIdAndChildrenIds = (
  id: string,
  taskDescriptions: Record<string, TaskDescriptionWithChildren>,
): string[] => {
  const getIdAndChildrenIds = (
    id: string,
    taskDescriptions: Record<string, TaskDescriptionWithChildren>,
  ): string[] => {
    const taskDescription = taskDescriptions[id] as
      TaskDescriptionWithChildren | undefined;
    return taskDescription === undefined
      ? []
      : [
          taskDescription.id,
          ...flatten(
            taskDescription.children.map((childId) =>
              getIdAndChildrenIds(childId, taskDescriptions),
            ),
          ),
        ];
  };
  return uniq(getIdAndChildrenIds(id, taskDescriptions));
};
