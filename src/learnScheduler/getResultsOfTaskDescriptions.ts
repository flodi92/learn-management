import { flatten, groupBy, uniq } from 'lodash';
import { TaskDescription, TimedResult } from '../model';
import { isNotUndefined } from '../utils';

interface TaskDescriptionWithChildren extends TaskDescription {
  children: string[];
}

const getTaskDescriptionsWithChildren = (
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

const getIdAndChildrenIds = (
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

export const getResultsOfTaskDescriptions = (
  results: TimedResult[],
  taskDescriptionsMap: Record<string, TaskDescription>,
) => {
  const taskDescriptionsWithChildrenMap =
    getTaskDescriptionsWithChildren(taskDescriptionsMap);

  const groupedResults = groupBy(results, (result) => result.id);

  const getRelevantResults = (taskDescription: TaskDescription) => {
    const relevantIds = getIdAndChildrenIds(
      taskDescription.id,
      taskDescriptionsWithChildrenMap,
    );

    return flatten(
      relevantIds.map((id) => groupedResults[id]).filter(isNotUndefined),
    );
  };

  return Object.fromEntries(
    Object.keys(groupedResults).map((id) => [
      id,
      getRelevantResults(taskDescriptionsMap[id]),
    ]),
  );
};
