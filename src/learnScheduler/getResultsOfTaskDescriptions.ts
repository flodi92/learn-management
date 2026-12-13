import { flatten, groupBy, uniq } from 'lodash';
import { TaskDescription, TimedResult } from '../model';
import { convertToMap } from './learnScheduler.utils';
import { isNotUndefined } from '../utils';

const getIdAndParentIds = (
  id: string,
  taskDescriptions: Record<string, TaskDescription>,
): string[] => {
  const getIdAndParentIds = (
    id: string,
    taskDescriptions: Record<string, TaskDescription>,
  ): string[] => {
    const taskDescription = taskDescriptions[id] as TaskDescription | undefined;
    return taskDescription === undefined
      ? []
      : [
          taskDescription.id,
          ...flatten(
            (taskDescription.parents ?? []).map((parentId) =>
              getIdAndParentIds(parentId, taskDescriptions),
            ),
          ),
        ];
  };
  return uniq(getIdAndParentIds(id, taskDescriptions));
};

export const getResultsOfTaskDescriptions = (
  results: TimedResult[],
  taskDescriptions: TaskDescription[],
) => {
  const groupedResults = groupBy(results, (result) => result.id);
  const taskDescriptionMap = convertToMap(taskDescriptions);

  const getRelevantResults = (taskDescription: TaskDescription) => {
    const relevantIds = getIdAndParentIds(
      taskDescription.id,
      taskDescriptionMap,
    );

    return flatten(
      relevantIds.map((id) => groupedResults[id]).filter(isNotUndefined),
    );
  };

  return Object.fromEntries(
    Object.keys(groupedResults).map((id) => [
      id,
      getRelevantResults(taskDescriptionMap[id]),
    ]),
  );
};
